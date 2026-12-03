import { mdCode, mdRef, mdText } from "./markdown";
import { commitUrl, prNumberFromSubject } from "./evidence";
import { isDeparted, type RepoStats } from "./ghosts";
import { runGit } from "./git";
import type { GitHubClient } from "./github";
import { parseIssueRefs } from "./links";
import { redactSecrets } from "./redact";

/**
 * Handover spec, Req 3: a cited handover note for one contributor, built from history only.
 * No model takes part, so there is nothing to verify away: every line links to its source.
 */
export interface HandoverInput {
  repoDir: string;
  stats: RepoStats;
  /** The contributor's name as shown in the app (emails never leave the server). */
  person: string;
  gh?: GitHubClient | null;
  slug?: { owner: string; repo: string } | null;
  /** Lower-cased names, emails and logins that opted out. */
  ignore?: Set<string>;
  departedAfterDays?: number;
  maxFiles?: number;
}

export interface HandoverRef {
  number: number;
  kind: "issue" | "pull-request" | "unknown";
  title?: string;
  url: string;
  closing: boolean;
}

export interface HandoverChange {
  sha: string;
  date: string;
  subject: string;
  url: string;
  refs: HandoverRef[];
  explained: boolean;
}

export interface HeldFile {
  file: string;
  /** Share of the file's added lines written by this person. */
  share: number;
  lines: number;
  changes: HandoverChange[];
}

export interface HandoverNote {
  person: { name: string; firstCommit: string; lastCommit: string; commits: number; linesAdded: number; inactive: boolean };
  window: { from: string; to: string; commits: number; inactiveAfterDays: number };
  files: HeldFile[];
  gaps: string[];
  candidates: { name: string; share: number }[];
  unknowns: string[];
  markdown: string;
}

export class HandoverError extends Error {
  constructor(
    public readonly code: "NOT_FOUND" | "OPTED_OUT",
    message: string,
  ) {
    super(message);
    this.name = "HandoverError";
  }
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthYear = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const pct = (x: number) => `${Math.round(x * 100)}%`;
/** Repository text (names, subjects, titles) is untrusted: see markdown.ts. */
const md = mdText;

const RS = "\x1e";
const US = "\x1f";

export async function buildHandover(input: HandoverInput): Promise<HandoverNote> {
  const { stats } = input;
  const ignore = input.ignore ?? new Set<string>();
  const days = input.departedAfterDays ?? 180;
  const owner = input.gh?.owner ?? input.slug?.owner ?? null;
  const repo = input.gh?.repo ?? input.slug?.repo ?? null;
  const link = (sha: string) => (owner && repo ? commitUrl(owner, repo, sha) : sha);
  const issueUrl = (n: number) => (owner && repo ? `https://github.com/${owner}/${repo}/issues/${n}` : `#${n}`);

  // 1. The person, by name. Same-name accounts: the one who wrote the most.
  const wanted = input.person.trim().toLowerCase();
  const matches = [...stats.authors.entries()].filter(([, a]) => a.name.toLowerCase() === wanted).sort((x, y) => y[1].linesAdded - x[1].linesAdded);
  const hit = matches[0];
  if (!hit) throw new HandoverError("NOT_FOUND", `No contributor called "${input.person}" in this repository's history.`);
  const [key, me] = hit;
  if (ignore.has(me.name.toLowerCase()) || ignore.has(me.email.toLowerCase())) {
    throw new HandoverError("OPTED_OUT", "This contributor asked not to be included, so there is no handover note for them.");
  }
  const inactive = isDeparted(me.lastCommit, stats.headDate, days);
  const isIgnored = (k: string) => {
    const a = stats.authors.get(k);
    return !a || ignore.has(a.name.toLowerCase()) || ignore.has(a.email.toLowerCase());
  };

  // 2. Files they hold: at least half of the living file's added lines.
  const held: HeldFile[] = [];
  for (const [file, byAuthor] of stats.files) {
    const total = [...byAuthor.values()].reduce((s, n) => s + n, 0);
    const mine = byAuthor.get(key) ?? 0;
    if (total < 10 || mine / total < 0.5) continue;
    held.push({ file, share: mine / total, lines: mine, changes: [] });
  }
  held.sort((a, b) => b.lines - a.lines);
  const files = held.slice(0, input.maxFiles ?? 8);

  // 3. Their documented changes in those files.
  let lookups = 0;
  const titles = new Map<number, { title: string; url: string; kind: HandoverRef["kind"] } | null>();
  for (const f of files) {
    let log = "";
    try {
      log = await runGit(input.repoDir, ["log", "--no-merges", "-F", `--author=${me.email}`, "--max-count=20", `--format=${RS}%H${US}%aI${US}%s${US}%b`, "--", f.file]);
    } catch {
      continue;
    }
    for (const rec of log.split(RS)) {
      if (!rec.trim()) continue;
      const [sha = "", date = "", subject = "", body = ""] = rec.split(US);
      const refs = new Map<number, HandoverRef>();
      for (const r of parseIssueRefs(`${subject}\n${body}`)) {
        if (r.owner && (r.owner.toLowerCase() !== owner?.toLowerCase() || r.repo?.toLowerCase() !== repo?.toLowerCase())) continue;
        refs.set(r.number, { number: r.number, kind: "unknown", url: issueUrl(r.number), closing: r.closing });
      }
      const squashed = prNumberFromSubject(subject);
      if (squashed && !refs.has(squashed)) refs.set(squashed, { number: squashed, kind: "pull-request", url: issueUrl(squashed), closing: false });
      const explained = body.trim().length >= 40;
      if (!refs.size && !explained) continue;
      for (const r of refs.values()) {
        if (!titles.has(r.number) && input.gh && lookups < 16) {
          lookups++;
          const issue = await input.gh.issue(r.number);
          titles.set(r.number, issue ? { title: redactSecrets(issue.title), url: issue.html_url, kind: issue.pull_request ? "pull-request" : "issue" } : null);
        }
        const t = titles.get(r.number);
        if (t) Object.assign(r, { title: t.title, url: t.url, kind: t.kind });
      }
      f.changes.push({ sha, date: date.trim(), subject: redactSecrets(subject), url: link(sha), refs: [...refs.values()], explained });
      if (f.changes.length >= 5) break;
    }
  }

  // 4. Gaps and 5. candidates.
  const gaps = files.filter((f) => f.changes.length === 0).map((f) => f.file);
  const totals = new Map<string, number>();
  let all = 0;
  for (const f of files) {
    for (const [k, n] of stats.files.get(f.file) ?? []) {
      all += n;
      if (k === key || isIgnored(k)) continue;
      const a = stats.authors.get(k)!;
      if (isDeparted(a.lastCommit, stats.headDate, days)) continue;
      totals.set(k, (totals.get(k) ?? 0) + n);
    }
  }
  const candidates = [...totals.entries()]
    .sort((x, y) => y[1] - x[1])
    .slice(0, 3)
    .map(([k, n]) => ({ name: stats.authors.get(k)!.name, share: all ? n / all : 0 }));

  const unknowns = [
    "Commit history shows when someone stopped committing, not whether they left the project or the company.",
    "Lines added are counted, not how well someone understands the code.",
  ];
  if (!input.gh) unknowns.push("GitHub wasn't asked, so issue and pull request titles are missing.");
  if (held.length > files.length) unknowns.push(`Only the ${files.length} largest of the ${held.length} files they hold are listed.`);

  const window = { from: stats.firstDate, to: stats.headDate, commits: stats.commits, inactiveAfterDays: days };
  const person = { name: me.name, firstCommit: me.firstCommit, lastCommit: me.lastCommit, commits: me.commits, linesAdded: me.linesAdded, inactive };
  const note: Omit<HandoverNote, "markdown"> = { person, window, files, gaps, candidates, unknowns };
  return { ...note, markdown: renderHandover(note, owner && repo ? `${owner}/${repo}` : "this repository") };
}

export function renderHandover(n: Omit<HandoverNote, "markdown">, where: string): string {
  const out: string[] = [];
  const p = n.person;
  out.push(`# Handover note: ${md(p.name)}`, "");
  out.push(`_${md(where)} · from ${n.window.commits.toLocaleString("en-GB")} commits between ${monthYear(n.window.from)} and ${monthYear(n.window.to)} · built from history only, without a language model._`, "");
  out.push(
    `${md(p.name)} committed from ${monthYear(p.firstCommit)} to ${monthYear(p.lastCommit)}: ${p.commits} commits, ${p.linesAdded.toLocaleString("en-GB")} lines added. ` +
      (p.inactive ? `Inactive: no commit in the ${n.window.inactiveAfterDays} days before the latest commit in the repository.` : "Still committing."),
    "",
  );
  if (!n.files.length) {
    out.push("They don't hold most of any file today, so there is nothing that only they wrote.", "");
  } else {
    out.push("## Code they hold", "", "| File | Their share | Lines they added |", "| --- | --- | --- |");
    for (const f of n.files) out.push(`| ${mdCode(f.file).replace(/\|/g, "\\|")} | ${pct(f.share)} | ${f.lines.toLocaleString("en-GB")} |`);
    out.push("");
    const explained = n.files.filter((f) => f.changes.length);
    if (explained.length) {
      out.push("## Why it is written the way it is", "");
      for (const f of explained) {
        out.push(`### ${mdCode(f.file)}`, "");
        for (const c of f.changes) {
          const refs = c.refs.map((r) => `${r.closing ? "fixes " : ""}${mdRef(`#${r.number}`, r.url)}${r.title ? ` "${md(r.title)}"` : ""}`).join(", ");
          out.push(`- ${mdRef(c.sha.slice(0, 7), c.url)} ${monthYear(c.date)}: "${md(c.subject)}"${refs ? `, ${refs}` : ""}${!refs && c.explained ? " (explained in the commit message)" : ""}`);
        }
        out.push("");
      }
    }
  }
  if (n.gaps.length) {
    out.push("## Knowledge gaps", "", "No change to these files has a linked issue, pull request or written explanation. Ask about them first:", "");
    for (const g of n.gaps) out.push(`- ${mdCode(g)}`);
    out.push("");
  }
  out.push("## Who could take it over", "");
  if (n.candidates.length) {
    for (const c of n.candidates) out.push(`- **${md(c.name)}** wrote ${pct(c.share)} of these files and is still active. A candidate based on commits, not a confirmed expert.`);
  } else {
    out.push("- No active contributor has written any of these files.");
  }
  out.push("", "## What this note can't know", "");
  for (const u of n.unknowns) out.push(`- ${u}`);
  out.push("", "_Built by Exit Interview from public git history. Every change above links to its commit or issue._");
  return out.join("\n");
}
