import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  askGhost,
  assertInsideRepo,
  checkChange,
  resolvePullRequest,
  type ChangeReport,
  collectRepoStats,
  ensureRepo,
  ghostsFrom,
  GitHubClient,
  hauntedFilesFrom,
  isValidSlug,
  llmConfigFromEnv,
  parseRepoSlug,
  readIgnoreList,
  runGit,
  type RepoStats,
} from "@exit-interview/core";

export const cacheDir = path.resolve(/*turbopackIgnore: true*/ process.env.EXIT_INTERVIEW_CACHE_DIR ?? path.join(process.cwd(), ".exit-interview-cache"));
const MAX_REPO_KB = Number(process.env.MAX_REPO_KB ?? 150_000);
const MAX_FILE_BYTES = 400_000;

export class UserError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export function parseRepo(input: string | null): { owner: string; repo: string } {
  const slug = input ? parseRepoSlug(input) : null;
  if (!slug || !isValidSlug(slug.owner, slug.repo)) {
    throw new UserError("Use the form owner/repository, for example expressjs/cors.");
  }
  return slug;
}

export function github(owner: string, repo: string) {
  return new GitHubClient(owner, repo, { token: process.env.GITHUB_TOKEN, cacheDir });
}

// One clone per repository at a time, even when several requests arrive together.
const inFlight = new Map<string, Promise<string>>();

/** Ask GitHub how big the repository is, and refuse ones this server will not clone. */
export async function checkRepo(owner: string, repo: string): Promise<{ sizeKb: number | null }> {
  const meta = await github(owner, repo).get<{ size: number; private: boolean }>("");
  if (meta && meta.size > MAX_REPO_KB) {
    throw new UserError(`${owner}/${repo} is ${Math.round(meta.size / 1024)} MB. This demo opens repositories up to ${Math.round(MAX_REPO_KB / 1024)} MB.`, 413);
  }
  return { sizeKb: meta?.size ?? null };
}

/** True when the repository is already in the local cache, so opening it skips the clone. */
export function isCached(owner: string, repo: string) {
  return existsSync(path.join(cacheDir, "repos", owner.toLowerCase(), repo.toLowerCase(), ".git"));
}

export async function openRepo(owner: string, repo: string, opts: { checked?: boolean } = {}): Promise<string> {
  const key = `${owner}/${repo}`.toLowerCase();
  const pending = inFlight.get(key);
  if (pending) return pending;
  const p = (async () => {
    if (!opts.checked) await checkRepo(owner, repo);
    try {
      return await ensureRepo(owner, repo, { cacheDir });
    } catch {
      throw new UserError(`Could not clone ${owner}/${repo}. Check that it exists and is public.`, 404);
    }
  })();
  inFlight.set(key, p);
  try {
    return await p;
  } finally {
    inFlight.delete(key);
  }
}

const BINARY = /\.(png|jpe?g|gif|webp|ico|svg|pdf|zip|gz|tgz|jar|woff2?|ttf|eot|mp[34]|mov|lock|bin|exe|dll|so|dylib|wasm|min\.js)$/i;

export async function listFiles(dir: string) {
  const [ls, head] = await Promise.all([runGit(dir, ["ls-files"]), runGit(dir, ["log", "-1", "--format=%H%x1f%aI"])]);
  const [sha = "", date = ""] = head.trim().split("\x1f");
  const files = ls
    .split("\n")
    .filter((f) => f && !BINARY.test(f))
    .slice(0, 5000);
  return { files, head: { sha, date } };
}

export async function readFileLines(dir: string, file: string, rev = "HEAD") {
  const rel = assertInsideRepo(dir, file);
  let text: string;
  try {
    text = await runGit(dir, ["show", `${rev}:${rel}`], { maxBufferBytes: MAX_FILE_BYTES * 4 });
  } catch {
    throw new UserError(`${file} does not exist in this repository.`, 404);
  }
  if (text.length > MAX_FILE_BYTES) throw new UserError(`${file} is too large to show here.`, 413);
  if (text.includes("\0")) throw new UserError(`${file} looks like a binary file.`, 415);
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

/**
 * People who asked to be left out (Privacy Policy, "How to opt out"), set by the operator as a
 * comma- or newline-separated list of names, emails or GitHub logins in OPT_OUT_LIST.
 * Combined with each repository's own .exitinterview-ignore.
 */
const OPT_OUT = new Set(
  (process.env.OPT_OUT_LIST ?? "")
    .split(/[,\n]/)
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean),
);
const OPTED_OUT_NAME = "A contributor who opted out";

async function excludedIn(dir: string) {
  const set = await readIgnoreList(dir);
  for (const x of OPT_OUT) set.add(x);
  const gone = (name: string, email?: string) => set.has(name.toLowerCase()) || (!!email && set.has(email.toLowerCase()));
  // Other people's comments can @-mention someone who opted out; mask those mentions too.
  const logins = [...set].filter((x) => /^[a-z0-9](?:[a-z0-9-]{0,38})$/.test(x));
  const alt = logins.map((l) => l.replace(/-/g, "\\-")).join("|");
  const mention = logins.length ? new RegExp(`@(${alt})\\b`, "gi") : null;
  const profile = logins.length ? new RegExp(`(github\\.com/)(${alt})\\b`, "gi") : null;
  const mask = (text: string) => (mention && profile ? text.replace(mention, "@[opted out]").replace(profile, "$1[opted out]") : text);
  return { gone, mask };
}

/** A full or abbreviated commit id, so that user input never reaches git as an option or a ref expression. */
export function parseRev(input: unknown): string | undefined {
  if (input == null || input === "") return undefined;
  if (typeof input !== "string" || !/^[0-9a-f]{7,40}$/i.test(input)) throw new UserError("That revision is not a commit id.");
  return input;
}

export async function explain(owner: string, repo: string, dir: string, file: string, line: number, question?: string, rev?: string) {
  const gh = github(owner, repo);
  const r = await askGhost({ repoDir: dir, file, line, question, gh, llm: llmConfigFromEnv(), extraIgnore: OPT_OUT, rev });
  const { gone, mask } = await excludedIn(dir);
  return {
    line,
    // Contributor emails are never sent to the browser.
    ghost: r.ghost ? { name: r.ghost.name, lastSeen: r.ghost.lastSeen } : null,
    mode: r.mode,
    answer: { ...r.answer, sentences: r.answer.sentences.map((s) => ({ ...s, text: mask(s.text) })) },
    evidence: r.evidence.map((e) => ({ ...e, text: mask(e.text), title: e.title ? mask(e.title) : e.title })),
    history: r.trace.history.map((c) => ({
      sha: c.sha,
      author: gone(c.authorName, c.authorEmail) ? OPTED_OUT_NAME : c.authorName,
      date: c.date,
      subject: mask(c.subject),
      noise: c.noise,
      noiseReason: c.noiseReason,
    })),
    rateLimited: gh.rateLimited,
  };
}

/** Change check for one pull request (change-check spec, Req 1.1). */
export async function checkPull(owner: string, repo: string, dir: string, number: number, onProgress: (stage: string, detail?: string) => void): Promise<ChangeReport & { number: number }> {
  onProgress("fetch", `#${number}`);
  let range;
  try {
    range = await resolvePullRequest(dir, number);
  } catch (err) {
    throw new UserError((err as Error).message, 404);
  }
  const { mask } = await excludedIn(dir);
  const report = await checkChange({ repoDir: dir, base: range.base, head: range.head, gh: github(owner, repo), extraIgnore: OPT_OUT, onProgress });
  return {
    ...report,
    number,
    findings: report.findings.map((f) => ({ ...f, headline: mask(f.headline), commit: { ...f.commit, subject: mask(f.commit.subject), body: mask(f.commit.body) } })),
  };
}

export interface PullSummary {
  number: number;
  title: string;
  author: string;
  state: "open" | "closed" | "merged";
  updated: string;
}

const pullsCache = new Map<string, { at: number; list: PullSummary[] }>();

/** The repository's most recently updated pull requests, kept for ten minutes. */
export async function recentPulls(owner: string, repo: string): Promise<PullSummary[]> {
  const key = `${owner}/${repo}`.toLowerCase();
  const hit = pullsCache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.list;
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "exit-interview" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  let list: PullSummary[] = [];
  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls?state=all&sort=updated&direction=desc&per_page=12`, { headers });
    if (res.ok) {
      const data = (await res.json()) as { number: number; title: string; user: { login: string } | null; state: string; merged_at: string | null; updated_at: string }[];
      list = data.map((p) => ({
        number: p.number,
        title: p.title,
        author: p.user?.login ?? "unknown",
        state: p.merged_at ? "merged" : p.state === "open" ? "open" : "closed",
        updated: p.updated_at,
      }));
    }
  } catch {
    /* offline: an empty list, the box still works */
  }
  const { gone } = await excludedIn(await openRepo(owner, repo));
  list = list.map((p) => (gone(p.author) ? { ...p, author: OPTED_OUT_NAME } : p));
  pullsCache.set(key, { at: Date.now(), list });
  return list;
}

const statsCache = new Map<string, { sha: string; stats: RepoStats }>();

export async function contributorReport(dir: string, days: number) {
  const sha = (await runGit(dir, ["rev-parse", "HEAD"])).trim();
  let entry = statsCache.get(dir);
  if (!entry || entry.sha !== sha) {
    entry = { sha, stats: await collectRepoStats(dir) };
    statsCache.set(dir, entry);
  }
  const { gone } = await excludedIn(dir);
  return {
    headDate: entry.stats.headDate,
    ghosts: ghostsFrom(entry.stats, days)
      .slice(0, 60)
      .map(({ email, ...g }) => (gone(g.name, email) ? { ...g, name: OPTED_OUT_NAME } : g)),
    hauntedFiles: hauntedFilesFrom(entry.stats, { departedAfterDays: days, limit: 60 }).map((file) => ({
      ...file,
      authors: file.authors.map((a) => (gone(a.name) ? { ...a, name: OPTED_OUT_NAME } : a)),
    })),
  };
}

export function errorResponse(err: unknown) {
  if (err instanceof UserError) return Response.json({ error: err.message }, { status: err.status });
  const e = err as { code?: string; message?: string };
  if (e?.code === "LINE_OUT_OF_RANGE" || e?.code === "PATH_OUTSIDE_REPO" || e?.code === "FILE_NOT_FOUND") {
    return Response.json({ error: e.message }, { status: 400 });
  }
  console.error(err);
  return Response.json({ error: "Something went wrong while reading the history. Try again in a moment." }, { status: 500 });
}
