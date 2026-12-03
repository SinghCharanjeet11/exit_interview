export interface IssueRef {
  owner?: string;
  repo?: string;
  number: number;
  /** True when a closing keyword (fixes/closes/resolves) precedes the reference. */
  closing: boolean;
}

const CLOSING = "(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)";
const REF = "(?:([A-Za-z0-9-]+)\\/([A-Za-z0-9._-]+))?#(\\d+)";

/**
 * Find issue/PR references such as "fixes #12", "Closes acme/api#7" or a plain "#40".
 * Closing references win when the same number appears twice. Pure: property-tested.
 */
export function parseIssueRefs(text: string): IssueRef[] {
  const found = new Map<string, IssueRef>();
  const re = new RegExp(`(?:\\b(${CLOSING})\\s*:?\\s+)?(?<=^|[\\s(\\[{,;])${REF}\\b`, "gi");
  for (const m of text.matchAll(re)) {
    const number = Number(m[4]);
    if (!Number.isSafeInteger(number) || number <= 0) continue;
    const ref: IssueRef = { number, closing: Boolean(m[1]) };
    if (m[2] && m[3]) {
      ref.owner = m[2];
      ref.repo = m[3];
    }
    const key = `${ref.owner ?? ""}/${ref.repo ?? ""}#${number}`;
    const prev = found.get(key);
    if (!prev || (!prev.closing && ref.closing)) found.set(key, ref);
  }
  return [...found.values()];
}

/** Parse "owner/repo" or a GitHub URL into its parts. */
export function parseRepoSlug(input: string): { owner: string; repo: string } | null {
  const trimmed = input.trim().replace(/\.git$/, "").replace(/\/+$/, "");
  const m =
    trimmed.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)/i) ??
    trimmed.match(/^([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)$/);
  if (!m || !m[1] || !m[2]) return null;
  return { owner: m[1], repo: m[2] };
}

/** What a GitHub link points at (github-deep-link spec, Req 1). */
export type GitHubLink =
  | { kind: "repo"; owner: string; repo: string }
  | { kind: "pull"; owner: string; repo: string; number: number }
  | { kind: "compare"; owner: string; repo: string; base: string; head: string }
  | {
      kind: "file";
      owner: string;
      repo: string;
      /** "{ref}/{path}" undivided: branch names may contain "/", so the server splits it against the clone. */
      rest: string;
      line: number | null;
      endLine: number | null;
    };

const OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO_RE = /^[A-Za-z0-9._-]{1,100}$/;
const SAFE_SEGMENT = /^[^\0-\x1f\x7f\\]+$/;

/**
 * Parse a github.com link. Only https://github.com and https://www.github.com are accepted:
 * no other host, no user-info, no port, no other scheme. The link itself is never fetched.
 * Pure: property-tested in links.prop.test.ts.
 */
export function parseGitHubUrl(input: string): GitHubLink | null {
  if (typeof input !== "string" || input.length > 2048) return null;
  // "..", also percent-encoded, is refused outright rather than normalised away by the URL parser.
  if (/(^|\/)(\.|%2e){2}(\/|$|[?#])/i.test(input)) return null;
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  if (url.hostname !== "github.com" && url.hostname !== "www.github.com") return null;

  const raw = url.pathname.split("/").filter(Boolean);
  let parts: string[];
  try {
    parts = raw.map((p) => decodeURIComponent(p));
  } catch {
    return null;
  }
  if (parts.some((p) => p === "." || p === ".." || !SAFE_SEGMENT.test(p))) return null;
  const [owner, repoRaw, kind, ...rest] = parts;
  if (!owner || !repoRaw) return null;
  const repo = repoRaw.replace(/\.git$/, "");
  if (!OWNER_RE.test(owner) || !REPO_RE.test(repo)) return null;

  if (!kind) return { kind: "repo", owner, repo };
  if (kind === "pull" && rest[0] && /^\d{1,9}$/.test(rest[0])) return { kind: "pull", owner, repo, number: Number(rest[0]) };
  if (kind === "compare" && rest.length) {
    const spec = rest.join("/");
    const m = /^(.+?)\.\.\.?(.+)$/.exec(spec);
    if (!m || !m[1] || !m[2]) return null;
    return { kind: "compare", owner, repo, base: m[1], head: m[2] };
  }
  if (kind === "blob" && rest.length >= 2) {
    const hash = /^#L(\d{1,7})(?:-L(\d{1,7}))?$/.exec(url.hash);
    const line = hash ? Number(hash[1]) : null;
    let endLine = hash && hash[2] ? Number(hash[2]) : null;
    if (line !== null && endLine !== null && endLine < line) endLine = null;
    if (line === 0) return null;
    return { kind: "file", owner, repo, rest: rest.join("/"), line, endLine: endLine === line ? null : endLine };
  }
  // tree/, issues/, actions/ and anything else: open the repository.
  return { kind: "repo", owner, repo };
}
