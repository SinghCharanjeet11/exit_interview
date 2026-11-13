/**
 * Every repository this browser has opened, newest first. Only the repository's name and when it
 * was last opened are kept, in this browser's localStorage: nothing is stored on a server.
 */
const KEY = "exit-interview:history";
const OLD_KEY = "exit-interview:recent";
const MAX = 100;

export interface Visit {
  slug: string;
  at: number;
}

function load(): Visit[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const list = JSON.parse(raw) as unknown;
      if (Array.isArray(list)) {
        return list
          .filter((x): x is Visit => !!x && typeof (x as Visit).slug === "string" && typeof (x as Visit).at === "number")
          .slice(0, MAX);
      }
    }
    // Carry over the short list kept by earlier versions.
    const old = window.localStorage.getItem(OLD_KEY);
    const slugs = old ? (JSON.parse(old) as unknown) : [];
    return Array.isArray(slugs) ? slugs.filter((s): s is string => typeof s === "string").map((slug, i) => ({ slug, at: Date.now() - i })) : [];
  } catch {
    return [];
  }
}

function save(list: Visit[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
    window.localStorage.removeItem(OLD_KEY);
  } catch {
    /* private window or storage blocked: history is a convenience only */
  }
  return list;
}

export const readHistory = (): Visit[] => load();

export function rememberRepo(slug: string): Visit[] {
  return save([{ slug, at: Date.now() }, ...load().filter((v) => v.slug.toLowerCase() !== slug.toLowerCase())]);
}

export function forgetRepo(slug: string): Visit[] {
  return save(load().filter((v) => v.slug !== slug));
}

export function clearHistory(): Visit[] {
  return save([]);
}

export const repoLink = (slug: string) => `/app?repo=${encodeURIComponent(slug)}`;

export function whenOpened(at: number) {
  const days = Math.floor((Date.now() - at) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
