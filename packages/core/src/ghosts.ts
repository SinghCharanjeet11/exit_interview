import { runGit } from "./git";
import type { Ghost, HauntedFile } from "./types";

const RS = "\x1e";
const US = "\x1f";

export interface AuthorStats {
  name: string;
  email: string;
  firstCommit: string;
  lastCommit: string;
  commits: number;
  linesAdded: number;
  files: Map<string, number>;
}

export interface RepoStats {
  headDate: string;
  /** Date of the oldest commit read. */
  firstDate: string;
  /** Commits read (merges excluded, bots included). */
  commits: number;
  authors: Map<string, AuthorStats>;
  /** file → (author key → lines added) */
  files: Map<string, Map<string, number>>;
}

export function isBot(name: string, email: string): boolean {
  return /\[bot\]|^dependabot|^renovate|^github-actions|noreply@github\.com$/i.test(name) || /\[bot\]@/i.test(email);
}

/** Parse `git log --format=RS%an US %ae US %aI --numstat` output. Exported for tests. */
export function parseNumstatLog(output: string, livingFiles?: Set<string>): RepoStats {
  const authors = new Map<string, AuthorStats>();
  const files = new Map<string, Map<string, number>>();
  let headDate = "";
  let firstDate = "";
  let commits = 0;

  for (const record of output.split(RS)) {
    if (!record.trim()) continue;
    const [header = "", ...rest] = record.split("\n");
    const [name = "", email = "", date = ""] = header.split(US);
    commits++;
    if (!headDate || date > headDate) headDate = date;
    if (date && (!firstDate || date < firstDate)) firstDate = date;
    if (isBot(name, email)) continue;

    const key = email.toLowerCase() || name.toLowerCase();
    let a = authors.get(key);
    if (!a) {
      a = { name, email, firstCommit: date, lastCommit: date, commits: 0, linesAdded: 0, files: new Map() };
      authors.set(key, a);
    }
    a.commits++;
    if (date < a.firstCommit) a.firstCommit = date;
    if (date > a.lastCommit) {
      a.lastCommit = date;
      a.name = name; // keep the most recent spelling of the name
    }

    for (const line of rest) {
      const m = line.match(/^(\d+|-)\t(\d+|-)\t(.+)$/);
      if (!m || m[1] === "-") continue; // binary files report "-"
      const added = Number(m[1]);
      const file = m[3]!;
      if (added === 0) continue;
      a.linesAdded += added;
      a.files.set(file, (a.files.get(file) ?? 0) + added);
      if (livingFiles && !livingFiles.has(file)) continue;
      let f = files.get(file);
      if (!f) files.set(file, (f = new Map()));
      f.set(key, (f.get(key) ?? 0) + added);
    }
  }
  return { headDate, firstDate, commits, authors, files };
}

export async function collectRepoStats(repoDir: string, maxCommits = 20000): Promise<RepoStats> {
  const [log, ls] = await Promise.all([
    runGit(repoDir, ["log", "--no-merges", "--no-renames", "--numstat", `--max-count=${maxCommits}`, `--format=${RS}%an${US}%ae${US}%aI`]),
    runGit(repoDir, ["ls-files"]),
  ]);
  return parseNumstatLog(log, new Set(ls.split("\n").filter(Boolean)));
}

export function isDeparted(lastCommit: string, headDate: string, days: number): boolean {
  return Date.parse(headDate) - Date.parse(lastCommit) > days * 86_400_000;
}

/** Fewest authors whose combined lines exceed half the total. Pure: property-tested. */
export function busFactor(lineCounts: number[]): number {
  const counts = lineCounts.filter((n) => n > 0).sort((a, b) => b - a);
  const total = counts.reduce((s, n) => s + n, 0);
  if (total === 0) return 0;
  let sum = 0;
  for (let i = 0; i < counts.length; i++) {
    sum += counts[i]!;
    if (sum * 2 > total) return i + 1;
  }
  return counts.length;
}

export function ghostsFrom(stats: RepoStats, departedAfterDays = 180): Ghost[] {
  return [...stats.authors.values()]
    .map((a) => ({
      name: a.name,
      email: a.email,
      firstCommit: a.firstCommit,
      lastCommit: a.lastCommit,
      commits: a.commits,
      linesAdded: a.linesAdded,
      departed: isDeparted(a.lastCommit, stats.headDate, departedAfterDays),
      topFiles: [...a.files.entries()]
        .sort((x, y) => y[1] - x[1])
        .slice(0, 5)
        .map(([file, linesAdded]) => ({ file, linesAdded })),
    }))
    .sort((x, y) => y.linesAdded - x.linesAdded);
}

export function hauntedFilesFrom(stats: RepoStats, opts: { departedAfterDays?: number; minLines?: number; limit?: number } = {}): HauntedFile[] {
  const days = opts.departedAfterDays ?? 180;
  const departed = new Set(
    [...stats.authors.entries()].filter(([, a]) => isDeparted(a.lastCommit, stats.headDate, days)).map(([k]) => k),
  );
  const out: HauntedFile[] = [];
  for (const [file, byAuthor] of stats.files) {
    const total = [...byAuthor.values()].reduce((s, n) => s + n, 0);
    if (total < (opts.minLines ?? 20)) continue;
    const ghostLines = [...byAuthor.entries()].filter(([k]) => departed.has(k)).reduce((s, [, n]) => s + n, 0);
    out.push({
      file,
      departedShare: ghostLines / total,
      busFactor: busFactor([...byAuthor.values()]),
      authors: [...byAuthor.entries()]
        .sort((x, y) => y[1] - x[1])
        .slice(0, 5)
        .map(([k, n]) => ({ name: stats.authors.get(k)?.name ?? k, share: n / total, departed: departed.has(k) })),
      candidate: (() => {
        // Handover spec, Req 2.1: the active author with the largest share is a candidate, nothing more.
        const best = [...byAuthor.entries()].filter(([k]) => !departed.has(k)).sort((x, y) => y[1] - x[1])[0];
        return best ? { name: stats.authors.get(best[0])?.name ?? best[0], share: best[1] / total } : null;
      })(),
    });
  }
  const size = (f: HauntedFile) => stats.files.get(f.file) ? [...stats.files.get(f.file)!.values()].reduce((s, n) => s + n, 0) : 0;
  return out.sort((a, b) => b.departedShare - a.departedShare || size(b) - size(a)).slice(0, opts.limit ?? 50);
}
