import { mdFence, mdRef, mdText } from "./markdown";
import { fileArea, isGeneratedPath, isTrivialLine, parseRemovedLines, type FileArea, type RemovedLine } from "./diff";
import { prNumberFromSubject, commitUrl } from "./evidence";
import { runGit } from "./git";
import type { GitHubClient } from "./github";
import { parseIssueRefs } from "./links";
import { readIgnoreList } from "./seance";
import { assessFinding, priorityRank, RISK_POLICY, EVIDENCE_LABEL, PRIORITY_LABEL, type Assessment, type FactRef, type FindingFacts } from "./risk";
import { redactSecrets } from "./redact";
import { traceLine } from "./trace";
import type { TracedCommit } from "./types";

const AREA_ORDER: FileArea[] = ["code", "test", "config", "docs"];

export const OPTED_OUT_NAME = "a contributor who opted out";

export interface ChangeRef {
  number: number;
  kind: "issue" | "pull-request" | "unknown";
  title?: string;
  url: string;
  /** True when the commit said "fixes/closes/resolves #N". */
  closing: boolean;
}

export interface ChangeLocation {
  file: string;
  /** Base-side line numbers, ascending. */
  lines: number[];
  /** Removed text, verbatim, in the same order as `lines`. */
  text: string[];
  /** True when the change rewrites these lines rather than only deleting them. */
  replaced: boolean;
  area: FileArea;
}

export interface ChangeFinding {
  commit: { sha: string; author: string; date: string; subject: string; body: string; url: string };
  locations: ChangeLocation[];
  refs: ChangeRef[];
  /** Req 2.3: the writing commit links an issue or PR, or explains itself in its body. */
  documented: boolean;
  /** The most important area among the locations: code, then test, config, docs. */
  area: FileArea;
  /** One sentence built only from structured fields and verbatim quotes (Req 3.3). */
  headline: string;
  /** Risk findings spec: priority, evidence quality, signals, unknowns and actions. */
  priority: Assessment["priority"];
  priorityReason: string;
  evidence: Assessment["evidence"];
  evidenceReason: string;
  signals: Assessment["signals"];
  unknowns: string[];
  actions: string[];
}

export interface ChangeCoverage {
  /** Files whose removed lines were traced. */
  files: number;
  /** Removed lines not checked, by reason. */
  skipped: { limit: number; tooLarge: number; traceFailed: number };
  /** Removed lines ignored on purpose, by reason. */
  ignored: { trivial: number; generated: number };
  /** The clone has shallow history, so older commits may be missing. */
  historyLimited: boolean;
}

export interface ChangeReport {
  base: string;
  head: string;
  /** Removed lines that were traced. */
  checkedLines: number;
  /** Removed lines left out by the caps or because tracing failed (Req 1.5). */
  skippedLines: number;
  /** Removed lines ignored as blank, punctuation or generated files. */
  ignoredLines: number;
  findings: ChangeFinding[];
  /** Checked lines whose writing commit carries no documented reason (Req 3.2). */
  quiet: number;
  coverage: ChangeCoverage;
  /** Version of the rules in risk.ts that produced this report. */
  policy: string;
}

export interface CheckChangeInput {
  repoDir: string;
  /** Base revision. Default "HEAD". */
  base?: string;
  /** Head revision. Omit to compare the working tree with `base` (Req 1.2). */
  head?: string;
  gh?: GitHubClient | null;
  /** "owner/repo" used for links when there is no GitHub client. */
  slug?: { owner: string; repo: string } | null;
  extraIgnore?: Iterable<string>;
  maxLines?: number;
  maxFiles?: number;
  maxFileLines?: number;
  onProgress?: (stage: string, detail?: string) => void;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthYear = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

/** "12", "12–13" or "4, 9–11" */
export function lineRanges(lines: number[]): string {
  const sorted = [...new Set(lines)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j]! + 1) j++;
    parts.push(i === j ? `${sorted[i]}` : `${sorted[i]}–${sorted[j]}`);
    i = j + 1;
  }
  return parts.join(", ");
}

function clip(s: string, n = 120) {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length <= n ? one : `${one.slice(0, n - 1).trimEnd()}…`;
}

/** Build the warning sentence from structured fields only (Req 3.3). */
export function findingHeadline(f: Omit<ChangeFinding, "headline">): string {
  const where = f.locations
    .slice(0, 2)
    .map((l) => `${l.lines.length === 1 ? "line" : "lines"} ${lineRanges(l.lines)} of ${l.file}`)
    .join(" and ");
  const more = f.locations.length > 2 ? ` and ${f.locations.length - 2} more files` : "";
  const verb = f.locations.every((l) => l.replaced) ? "Rewrites" : f.locations.some((l) => l.replaced) ? "Changes" : "Removes";
  const total = f.locations.reduce((n, l) => n + l.lines.length, 0);
  const pronoun = total === 1 ? "it" : "them";
  let s = `${verb} ${where}${more}. ${f.commit.author} wrote ${pronoun} in ${monthYear(f.commit.date)}: "${clip(f.commit.subject)}"`;
  const titled = f.refs.filter((r) => r.title);
  const lead = titled.find((r) => r.kind === "issue") ?? titled[0] ?? f.refs[0];
  if (lead) {
    const label = lead.kind === "pull-request" ? "pull request" : lead.kind === "issue" ? "issue" : "";
    const ref = `${label ? `${label} ` : ""}#${lead.number}`;
    s += lead.title ? ` (${lead.closing ? "fixes " : "see "}${ref}: "${clip(lead.title)}")` : ` (${lead.closing ? "fixes" : "see"} ${ref})`;
  }
  return `${s}.`;
}

/** Map base-side line number → blame commit for a range, so that lines can be grouped before tracing. */
async function blameRange(repoDir: string, rev: string, file: string, start: number, end: number): Promise<Map<number, string>> {
  const out = new Map<number, string>();
  try {
    const text = await runGit(repoDir, ["blame", "--porcelain", "-w", "-L", `${start},${end}`, rev, "--", file]);
    for (const l of text.split("\n")) {
      const m = /^([0-9a-f]{40}) \d+ (\d+)/.exec(l);
      if (m) out.set(Number(m[2]), m[1]!);
    }
  } catch {
    /* blame failed: every line is traced on its own */
  }
  return out;
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]!);
    }
  });
  await Promise.all(workers);
  return results;
}

async function fileLength(repoDir: string, rev: string, file: string): Promise<number> {
  try {
    const n = (await runGit(repoDir, ["show", `${rev}:${file}`])).split("\n").length;
    return n;
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}

/**
 * Warn about lines a change removes that were written for a documented reason.
 * Change-check spec, requirements 1–3.
 */
export async function checkChange(input: CheckChangeInput): Promise<ChangeReport> {
  const base = input.base ?? "HEAD";
  const maxLines = input.maxLines ?? 60;
  const maxFiles = input.maxFiles ?? 12;
  const maxFileLines = input.maxFileLines ?? 5000;
  const progress = input.onProgress ?? (() => undefined);
  const owner = input.gh?.owner ?? input.slug?.owner ?? null;
  const repo = input.gh?.repo ?? input.slug?.repo ?? null;

  progress("diff", input.head ? `${base.slice(0, 7)}..${input.head.slice(0, 7)}` : "working tree");
  // Renames are found explicitly, so a moved file reports only the lines it really changed.
  const diffArgs = ["diff", "-U0", "--no-color", "--no-ext-diff", "--find-renames", "--src-prefix=a/", "--dst-prefix=b/", base];
  if (input.head) diffArgs.push(input.head);
  const removed = parseRemovedLines(await runGit(input.repoDir, diffArgs));

  // Filters (Req 1.4, 2.4) and caps (Req 1.5).
  let ignoredLines = 0;
  const ignored = { trivial: 0, generated: 0 };
  const skipped = { limit: 0, tooLarge: 0, traceFailed: 0 };
  const byFile = new Map<string, RemovedLine[]>();
  for (const r of removed) {
    if (isGeneratedPath(r.file) || isTrivialLine(r.text)) {
      ignoredLines++;
      if (isGeneratedPath(r.file)) ignored.generated++;
      else ignored.trivial++;
      continue;
    }
    const list = byFile.get(r.file) ?? [];
    list.push(r);
    byFile.set(r.file, list);
  }
  let skippedLines = 0;
  const selected: RemovedLine[] = [];
  let files = 0;
  for (const [file, list] of byFile) {
    if (files >= maxFiles || selected.length >= maxLines) {
      skippedLines += list.length;
      skipped.limit += list.length;
      continue;
    }
    if ((await fileLength(input.repoDir, base, file)) > maxFileLines) {
      skippedLines += list.length;
      skipped.tooLarge += list.length;
      continue;
    }
    files++;
    const room = maxLines - selected.length;
    selected.push(...list.slice(0, room));
    skippedLines += Math.max(0, list.length - room);
    skipped.limit += Math.max(0, list.length - room);
  }

  // Group lines by blame commit, then trace one representative per group (Req 2.1).
  progress("trace", `${selected.length} line${selected.length === 1 ? "" : "s"} in ${files} file${files === 1 ? "" : "s"}`);
  const groups = new Map<string, RemovedLine[]>();
  for (const file of new Set(selected.map((s) => s.file))) {
    const mine = selected.filter((s) => s.file === file);
    const blame = await blameRange(input.repoDir, base, file, mine[0]!.line, mine.at(-1)!.line);
    for (const r of mine) {
      const key = `${file}\0${blame.get(r.line) ?? `line-${r.line}`}`;
      const g = groups.get(key) ?? [];
      g.push(r);
      groups.set(key, g);
    }
  }

  const traceOne = async (r: RemovedLine) => {
    try {
      return await traceLine(input.repoDir, r.file, r.line, { rev: base, maxCommits: 30 });
    } catch {
      return null;
    }
  };
  const tracedGroups = await mapLimit([...groups.values()], 4, async (lines) => {
    const t = await traceOne(lines[0]!);
    // A shared blame commit that was only formatting says nothing about the other lines: trace each.
    if (t && t.history[0]?.noise && lines.length > 1) {
      const rest = await mapLimit(lines.slice(1), 4, async (r) => ({ lines: [r], writer: (await traceOne(r))?.latest ?? null }));
      return [{ lines: [lines[0]!], writer: t.latest }, ...rest];
    }
    return [{ lines, writer: t?.latest ?? null }];
  });
  const traced: { lines: RemovedLine[]; writer: TracedCommit | null }[] = tracedGroups.flat();

  const ignore = await readIgnoreList(input.repoDir, base);
  for (const x of input.extraIgnore ?? []) if (x.trim()) ignore.add(x.trim().toLowerCase());

  // Group by writing commit across files (Req 2.2).
  const bySha = new Map<string, { writer: TracedCommit; lines: RemovedLine[] }>();
  let checkedLines = 0;
  for (const { lines, writer } of traced) {
    if (!writer) {
      skippedLines += lines.length;
      skipped.traceFailed += lines.length;
      continue;
    }
    checkedLines += lines.length;
    const entry = bySha.get(writer.sha) ?? { writer, lines: [] };
    entry.lines.push(...lines);
    bySha.set(writer.sha, entry);
  }

  progress("reasons", `${bySha.size} commit${bySha.size === 1 ? "" : "s"}`);
  const historyLimited = await isShallow(input.repoDir);
  const findings: ChangeFinding[] = [];
  for (const { writer, lines } of bySha.values()) {
    const optedOut = ignore.has(writer.authorName.toLowerCase()) || ignore.has(writer.authorEmail.toLowerCase());
    const refs = new Map<number, ChangeRef>();
    const bodies = new Map<number, string>();
    const issueUrl = (n: number) => (owner && repo ? `https://github.com/${owner}/${repo}/issues/${n}` : `#${n}`);
    for (const r of parseIssueRefs(`${writer.subject}\n${writer.body}`)) {
      if (r.owner && (r.owner.toLowerCase() !== owner?.toLowerCase() || r.repo?.toLowerCase() !== repo?.toLowerCase())) continue;
      refs.set(r.number, { number: r.number, kind: "unknown", url: issueUrl(r.number), closing: r.closing });
    }
    const squashed = prNumberFromSubject(writer.subject);
    if (squashed && !refs.has(squashed)) refs.set(squashed, { number: squashed, kind: "pull-request", url: issueUrl(squashed), closing: false });
    if (input.gh) {
      const pulls = await input.gh.pullsForCommit(writer.sha);
      for (const p of (pulls ?? []).slice(0, 2)) {
        if (!refs.has(p.number)) refs.set(p.number, { number: p.number, kind: "pull-request", url: p.html_url, closing: false, title: p.title });
        if (p.body) bodies.set(p.number, p.body);
      }
      for (const ref of [...refs.values()].slice(0, 4)) {
        if (ref.title && bodies.has(ref.number)) continue;
        const issue = await input.gh.issue(ref.number);
        if (!issue) continue;
        ref.title = issue.title;
        ref.url = issue.html_url;
        ref.kind = issue.pull_request ? "pull-request" : "issue";
        if (issue.body) bodies.set(ref.number, issue.body);
      }
    }

    const locations = new Map<string, ChangeLocation>();
    for (const l of lines.sort((a, b) => (a.file === b.file ? a.line - b.line : a.file < b.file ? -1 : 1))) {
      const loc = locations.get(l.file) ?? { file: l.file, lines: [], text: [], replaced: true, area: fileArea(l.file) };
      loc.lines.push(l.line);
      loc.text.push(redactSecrets(l.text));
      loc.replaced &&= l.replaced;
      locations.set(l.file, loc);
    }

    const areas = [...locations.values()].map((l) => l.area);
    const area = AREA_ORDER.find((a) => areas.includes(a)) ?? "code";
    const refList = [...refs.values()].sort((a, b) => Number(b.closing) - Number(a.closing) || a.number - b.number);
    for (const r of refList) if (r.title !== undefined) r.title = redactSecrets(r.title);
    const url = owner && repo ? commitUrl(owner, repo, writer.sha) : writer.sha;
    const subject = redactSecrets(writer.subject);
    const body = redactSecrets(writer.body);
    const facts = await collectFacts(input, writer, refList, bodies, { subject, body, url, area, historyLimited });
    const assessment = assessFinding(facts);
    const partial: Omit<ChangeFinding, "headline"> = {
      commit: { sha: writer.sha, author: optedOut ? OPTED_OUT_NAME : writer.authorName, date: writer.date, subject, body, url },
      locations: [...locations.values()],
      refs: refList,
      documented: assessment.documented,
      area,
      priority: assessment.priority,
      priorityReason: assessment.priorityReason,
      evidence: assessment.evidence,
      evidenceReason: assessment.evidenceReason,
      signals: assessment.signals,
      unknowns: assessment.unknowns,
      actions: assessment.actions,
    };
    findings.push({ ...partial, headline: findingHeadline(partial) });
  }

  // Req 3.1: documented first, code before tests, config and docs, then most linked, then most lines.
  const size = (f: ChangeFinding) => f.locations.reduce((n, l) => n + l.lines.length, 0);
  findings.sort(
    (a, b) =>
      priorityRank(a.priority) - priorityRank(b.priority) ||
      Number(b.documented) - Number(a.documented) ||
      AREA_ORDER.indexOf(a.area) - AREA_ORDER.indexOf(b.area) ||
      b.refs.length - a.refs.length ||
      size(b) - size(a),
  );
  const quiet = findings.filter((f) => !f.documented).reduce((n, f) => n + size(f), 0);

  const head = input.head ?? "WORKTREE";
  return {
    base,
    head,
    checkedLines,
    skippedLines,
    ignoredLines,
    findings,
    quiet,
    coverage: { files, skipped, ignored, historyLimited },
    policy: RISK_POLICY,
  };
}

/** True when the clone was made with --depth, so history is cut short. */
export async function isShallow(repoDir: string): Promise<boolean> {
  try {
    return (await runGit(repoDir, ["rev-parse", "--is-shallow-repository"])).trim() === "true";
  } catch {
    return false;
  }
}

/** Files changed by one commit. */
async function filesInCommit(repoDir: string, sha: string): Promise<string[]> {
  try {
    const out = await runGit(repoDir, ["show", "--format=", "--name-only", "--no-renames", sha]);
    return out.split("\n").filter(Boolean).slice(0, 200);
  } catch {
    return [];
  }
}

const REVERTS = /This reverts commit ([0-9a-f]{7,40})/;
const PICKED = /\(cherry picked from commit ([0-9a-f]{7,40})\)/;

/** Everything risk.ts needs about one writing commit, read from git and (when available) GitHub. */
async function collectFacts(
  input: CheckChangeInput,
  writer: TracedCommit,
  refs: ChangeRef[],
  bodies: Map<number, string>,
  base: { subject: string; body: string; url: string; area: FileArea; historyLimited: boolean },
): Promise<FindingFacts> {
  const testsInCommit = (await filesInCommit(input.repoDir, writer.sha)).filter((f) => fileArea(f) === "test");
  const reverted = /^Revert "/.test(writer.subject) || REVERTS.test(writer.body);
  const picked = PICKED.exec(writer.body);
  const lineage = reverted
    ? { kind: "revert" as const, sha: REVERTS.exec(writer.body)?.[1] ?? null }
    : picked
      ? { kind: "cherry-pick" as const, sha: picked[1] ?? null }
      : null;

  let reviews: FindingFacts["reviews"] = null;
  const pr = refs.find((r) => r.kind === "pull-request");
  if (pr && input.gh) {
    const [a, b] = await Promise.all([input.gh.reviews(pr.number), input.gh.reviewComments(pr.number)]);
    if (a || b) {
      const count = [...(a ?? []), ...(b ?? [])].filter((x) => (x.body ?? "").trim().length > 20).length;
      reviews = { pr: pr.number, url: pr.url, count };
    }
  }

  const factRefs: FactRef[] = refs.map((r) => ({
    number: r.number,
    kind: r.kind,
    url: r.url,
    closing: r.closing,
    title: r.title,
    body: bodies.has(r.number) ? redactSecrets(bodies.get(r.number)!) : undefined,
  }));
  return { subject: base.subject, body: base.body, commitUrl: base.url, area: base.area, refs: factRefs, reviews, testsInCommit, lineage, historyLimited: base.historyLimited };
}

export interface ResolvedPull {
  number: number;
  base: string;
  head: string;
}

/**
 * Fetch a pull request's head into the clone and find where it forked from the default
 * branch (Req 1.1). Uses a private ref namespace so that branches are never touched.
 */
export async function resolvePullRequest(repoDir: string, number: number): Promise<ResolvedPull> {
  if (!Number.isSafeInteger(number) || number <= 0) throw new Error(`"${number}" is not a pull request number.`);
  const ref = `refs/exit-interview/pr-${number}`;
  try {
    await runGit(repoDir, ["fetch", "--quiet", "--no-tags", "--no-write-fetch-head", "origin", `+pull/${number}/head:${ref}`], {
      timeoutMs: 3 * 60_000,
    });
  } catch {
    // Offline, or the ref was fetched before: use what is there.
    await runGit(repoDir, ["rev-parse", "--verify", ref]).catch(() => {
      throw new Error(`Pull request #${number} could not be fetched. Check that it exists and the repository is public.`);
    });
  }
  const head = (await runGit(repoDir, ["rev-parse", ref])).trim();
  let base = (await runGit(repoDir, ["merge-base", "HEAD", ref])).trim();
  if (base === head) {
    // Already merged with a merge commit: compare with the branch it was merged into.
    const merges = (await runGit(repoDir, ["rev-list", "--ancestry-path", "--merges", "--reverse", `${head}..HEAD`])).trim().split("\n");
    const merge = merges.find(Boolean);
    if (merge) base = (await runGit(repoDir, ["merge-base", `${merge}^1`, head])).trim();
  }
  return { number, base, head };
}

/** "owner/repo#12", "https://github.com/owner/repo/pull/12/files" → parts. */
export function parsePullRef(input: string): { owner: string; repo: string; number: number } | null {
  const t = input.trim();
  const m =
    t.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)\/pull\/(\d+)/i) ??
    t.match(/^([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)#(\d+)$/);
  if (!m || !m[1] || !m[2] || !m[3]) return null;
  return { owner: m[1], repo: m[2], number: Number(m[3]) };
}

/** Markdown for chat (MCP) and pull request comments. Built only from the report's fields. */
export function renderChangeMarkdown(report: ChangeReport, opts: { title?: string; maxQuiet?: number } = {}): string {
  const out: string[] = [];
  const documented = report.findings.filter((f) => f.documented);
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  out.push(`### ${opts.title ?? "Before you delete it"}`);
  if (documented.length === 0) {
    out.push(
      "",
      `**No historical warning found.** None of the ${plural(report.checkedLines, "removed line")} checked was written for a documented reason. ` +
        "That doesn't mean the change is safe: it means history gives no reason to stop.",
    );
  } else {
    const high = documented.filter((f) => f.priority === "high").length;
    out.push(
      "",
      `This change removes or rewrites ${documented.length === 1 ? "lines" : "lines in " + documented.length + " places"} that history says were written on purpose` +
        (high ? ` (${high} high priority)` : "") +
        ":",
      "",
    );
    for (const f of documented) {
      const sha = f.commit.sha.slice(0, 7);
      // Headlines quote commit subjects, issue titles and author names: escape them (markdown.ts).
      const links = [mdRef(sha, f.commit.url), ...f.refs.slice(0, 3).map((r) => mdRef(`#${r.number}`, r.url))].join(" · ");
      out.push(`- **${PRIORITY_LABEL[f.priority]} · ${EVIDENCE_LABEL[f.evidence]}.** ${mdText(f.headline)} ${links}`);
      if (f.signals.length) out.push(`  - Why it fired: ${f.signals.map((s) => s.label).join("; ")}.`);
      if (f.actions.length) out.push(`  - Before merging: ${f.actions.join(" ")}`);
      if (f.unknowns.length) out.push(`  - Not known: ${f.unknowns[0]}`);
      const first = f.locations[0];
      if (first && first.text.length) {
        out.push(...mdFence([...first.text.slice(0, 4), ...(first.text.length > 4 ? ["…"] : [])], "  "));
      }
    }
  }
  const notes: string[] = [`${plural(report.checkedLines, "removed line")} traced in ${plural(report.coverage.files, "file")}`];
  if (report.quiet) notes.push(`${report.quiet} with no documented reason`);
  const sk = report.coverage.skipped;
  if (sk.limit) notes.push(`${sk.limit} over the limit, not checked`);
  if (sk.tooLarge) notes.push(`${sk.tooLarge} in files too large to trace`);
  if (sk.traceFailed) notes.push(`${sk.traceFailed} could not be traced`);
  if (report.ignoredLines) notes.push(`${report.ignoredLines} blank, punctuation or generated`);
  out.push("", `_${notes.join(" · ")}._`);
  if (report.coverage.historyLimited) out.push("", "_This checkout has shallow history, so older reasons may be missing. Use `fetch-depth: 0`._");
  out.push(
    "",
    `_Exit Interview reads public git and GitHub history. Priority and evidence come from fixed rules (policy ${report.policy}); warnings are advice, not predictions._`,
  );
  return out.join("\n");
}
