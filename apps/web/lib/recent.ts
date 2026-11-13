/** Repositories this browser opened recently. Stored only in this browser; never required. */
const KEY = "exit-interview:recent";
const MAX = 6;

export function readRecent(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function rememberRepo(slug: string): string[] {
  const next = [slug, ...readRecent().filter((s) => s.toLowerCase() !== slug.toLowerCase())].slice(0, MAX);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private window or storage blocked: the list is a convenience only */
  }
  return next;
}

export function forgetRepo(slug: string): string[] {
  const next = readRecent().filter((s) => s !== slug);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}
