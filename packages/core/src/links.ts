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
