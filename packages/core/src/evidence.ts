import type { GitHubClient, GhComment, GhReview } from "./github";
import { parseIssueRefs } from "./links";
import { redactSecrets } from "./redact";
import type { Evidence, EvidenceKind, LineTrace, TracedCommit } from "./types";

export type EvidenceDraft = Omit<Evidence, "id">;

export interface BuildEvidenceOptions {
  /** How many meaningful commits to expand into PRs and issues. Default 4. */
  maxCommits?: number;
  /** Max characters of text per item (Req 4.3). Default 1200. */
  maxTextChars?: number;
  /** Lower-cased names, emails or logins that opted out (Req 4.4). */
  ignore?: Set<string>;
  maxCommentsPerThread?: number;
}

export function truncate(text: string, max: number): string {
  const clean = redactSecrets(text.replace(/\r\n/g, "\n").replace(/<!--[\s\S]*?-->/g, "")).trim();
  return clean.length <= max ? clean : `${clean.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/**
 * Deduplicate by URL, order by date (then URL) and number the items E1..En.
 * Pure and deterministic (Req 4.1): property-tested in evidence.prop.test.ts.
 */
export function assignIds(drafts: EvidenceDraft[]): Evidence[] {
  const byUrl = new Map<string, EvidenceDraft>();
  for (const d of drafts) if (!byUrl.has(d.url)) byUrl.set(d.url, d);
  return [...byUrl.values()]
    .sort((a, b) => (a.date === b.date ? (a.url < b.url ? -1 : a.url > b.url ? 1 : 0) : a.date < b.date ? -1 : 1))
    .map((d, i) => ({ id: `E${i + 1}`, ...d }));
}

export function commitUrl(owner: string, repo: string, sha: string) {
  return `https://github.com/${owner}/${repo}/commit/${sha}`;
}

const short = (sha: string) => sha.slice(0, 7);

function commitDraft(owner: string, repo: string, c: TracedCommit, max: number, origin: boolean, latest: boolean): EvidenceDraft {
  const diff = [...c.change.removed.map((l) => `- ${l}`), ...c.change.added.map((l) => `+ ${l}`)].join("\n");
  return {
    kind: "commit",
    author: c.authorName,
    date: c.date,
    url: commitUrl(owner, repo, c.sha),
    title: redactSecrets(c.subject),
    text: truncate(`${c.subject}\n\n${c.body}\n\nChange to this line:\n${diff}`, max),
    via: c.sha,
    relation: origin ? "introduced" : "modified",
    basis: latest
      ? "The commit that last changed this code with intent (traced with git log -L)."
      : origin
        ? "The earliest meaningful commit that touched this code (traced with git log -L)."
        : "An earlier meaningful commit that changed this code (traced with git log -L).",
  };
}

/** Squash-merged commits usually end with "(#123)". */
export function prNumberFromSubject(subject: string): number | null {
  const m = subject.match(/\(#(\d+)\)\s*$/);
  return m ? Number(m[1]) : null;
}

/**
 * Collect commits, the PRs that contain them, review threads and linked issues.
 * Falls back to commit-only evidence when GitHub is unavailable (Req 3.5).
 */
export async function buildEvidence(trace: LineTrace, gh: GitHubClient | null, opts: BuildEvidenceOptions = {}): Promise<Evidence[]> {
  const max = opts.maxTextChars ?? 1200;
  const perThread = opts.maxCommentsPerThread ?? 6;
  const ignore = opts.ignore ?? new Set<string>();
  const owner = gh?.owner ?? "local";
  const repo = gh?.repo ?? "repo";
  const blocked = (...ids: (string | undefined | null)[]) => ids.some((id) => id && ignore.has(id.toLowerCase()));

  const drafts: EvidenceDraft[] = [];
  const commits = trace.meaningful.slice(0, opts.maxCommits ?? 4);
  for (const c of commits) {
    if (!blocked(c.authorName, c.authorEmail)) drafts.push(commitDraft(owner, repo, c, max, c === trace.origin, c === trace.latest));
  }
  if (!gh) return assignIds(drafts);

  // number → sha of the traced commit it was reached from (first one wins: newest first), and how
  const pullVia = new Map<number, string>();
  const pullBasis = new Map<number, string>();
  const issueVia = new Map<number, string>();
  const issueBasis = new Map<number, string>();
  for (const c of commits) {
    const pulls = await gh.pullsForCommit(c.sha);
    if (pulls && pulls.length) {
      for (const p of pulls.slice(0, 2)) {
        if (pullVia.has(p.number)) continue;
        pullVia.set(p.number, c.sha);
        pullBasis.set(p.number, `The pull request that contains commit ${short(c.sha)} (GitHub API).`);
      }
    } else {
      const n = prNumberFromSubject(c.subject);
      if (n && !pullVia.has(n)) {
        pullVia.set(n, c.sha);
        pullBasis.set(n, `Named as (#${n}) in the subject of commit ${short(c.sha)}.`);
      }
    }
    for (const ref of parseIssueRefs(`${c.subject}\n${c.body}`)) {
      if (ref.owner || issueVia.has(ref.number)) continue;
      issueVia.set(ref.number, c.sha);
      issueBasis.set(ref.number, `${ref.closing ? "Closed by" : "Referenced as #" + ref.number + " in"} commit ${short(c.sha)}.`);
    }
  }

  const pushComments = (items: (GhComment | GhReview)[] | null, kind: EvidenceKind, title: string, via: string, basis: string) => {
    if (!items) return;
    const useful = items.filter((x) => (x.body ?? "").trim().length > 20 && !blocked(x.user?.login));
    // Prefer comments on the traced file, then keep the earliest ones.
    useful.sort((a, b) => Number("path" in b && b.path === trace.file) - Number("path" in a && a.path === trace.file));
    for (const x of useful.slice(0, perThread)) {
      drafts.push({
        kind,
        author: x.user?.login ?? "unknown",
        date: ("submitted_at" in x ? x.submitted_at : x.created_at) ?? "",
        url: x.html_url,
        title,
        text: truncate(x.body ?? "", max),
        via,
        relation: kind === "review-comment" ? "reviewed" : "discussed",
        basis,
      });
    }
  };

  for (const [n, via] of pullVia) {
    const pr = await gh.pull(n);
    if (!pr) continue;
    if (!blocked(pr.user?.login)) {
      drafts.push({
        kind: "pull-request",
        author: pr.user?.login ?? "unknown",
        date: pr.created_at,
        url: pr.html_url,
        title: redactSecrets(`PR #${pr.number}: ${pr.title}`),
        text: truncate(`${pr.title}\n\n${pr.body ?? ""}`, max),
        via,
        relation: "discussed",
        basis: pullBasis.get(n) ?? `Pull request #${n}.`,
      });
    }
    for (const ref of parseIssueRefs(pr.body ?? "")) {
      if (ref.owner || ref.number === n || issueVia.has(ref.number)) continue;
      issueVia.set(ref.number, via);
      issueBasis.set(ref.number, `Linked from the description of pull request #${n}.`);
    }
    pushComments(await gh.reviews(n), "review-comment", `Review on PR #${n}`, via, `A review on pull request #${n}, which contains commit ${short(via)}.`);
    pushComments(await gh.reviewComments(n), "review-comment", `Review on PR #${n}`, via, `A review on pull request #${n}, which contains commit ${short(via)}.`);
    pushComments(await gh.issueComments(n), "comment", `Discussion on PR #${n}`, via, `A comment in the discussion of pull request #${n}.`);
  }

  for (const [n, via] of [...issueVia].slice(0, 4)) {
    if (pullVia.has(n)) continue;
    const issue = await gh.issue(n);
    if (!issue || blocked(issue.user?.login)) continue;
    const isPr = Boolean(issue.pull_request);
    drafts.push({
      kind: isPr ? "pull-request" : "issue",
      author: issue.user?.login ?? "unknown",
      date: issue.created_at,
      url: issue.html_url,
      title: redactSecrets(`${isPr ? "PR" : "Issue"} #${issue.number}: ${issue.title}`),
      text: truncate(`${issue.title}\n\n${issue.body ?? ""}`, max),
      via,
      relation: "referenced",
      basis: issueBasis.get(n) ?? `Referenced as #${n}.`,
    });
    pushComments(await gh.issueComments(n), "comment", `Discussion on #${n}`, via, `A comment in the discussion of ${isPr ? "pull request" : "issue"} #${n}.`);
  }

  return assignIds(drafts);
}
