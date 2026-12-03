import "server-only";
import { existsSync } from "node:fs";
import { appendFile, mkdir, readdir, rm, stat, utimes } from "node:fs/promises";
import path from "node:path";
import {
  askFollowUp,
  askGhost,
  assertInsideRepo,
  buildHandover,
  checkChange,
  HandoverError,
  redactSecrets,
  resolveBlob,
  resolveCompare,
  resolvePullRequest,
  RISK_POLICY,
  type ChangeReport,
  type FollowUpIntent,
  collectRepoStats,
  ensureRepo,
  ghostsFrom,
  GitHubClient,
  hauntedFilesFrom,
  llmConfigFromEnv,
  readIgnoreList,
  runGit,
  type RepoStats,
} from "@exit-interview/core";
import { UserError } from "./respond";

export { errorResponse, UserError } from "./respond";

export const cacheDir = path.resolve(/*turbopackIgnore: true*/ process.env.EXIT_INTERVIEW_CACHE_DIR ?? path.join(process.cwd(), ".exit-interview-cache"));
const MAX_REPO_KB = Number(process.env.MAX_REPO_KB ?? 150_000);
const MAX_CACHED_REPOS = Number(process.env.MAX_CACHED_REPOS ?? 40);
const MAX_FILE_BYTES = 400_000;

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
    const fresh = !isCached(owner, repo);
    let dir: string;
    try {
      dir = await ensureRepo(owner, repo, { cacheDir });
    } catch {
      throw new UserError(`Could not clone ${owner}/${repo}. Check that it exists and is public.`, 404);
    }
    await touch(dir);
    // GitHub's size answer can be missing (rate limit, outage), so measure what actually arrived.
    if (fresh) {
      await evictOldClones(dir);
      const kb = await packSizeKb(dir);
      if (kb > MAX_REPO_KB) {
        await rm(dir, { recursive: true, force: true }).catch(() => undefined);
        throw new UserError(`${owner}/${repo} is ${Math.round(kb / 1024)} MB. This demo opens repositories up to ${Math.round(MAX_REPO_KB / 1024)} MB.`, 413);
      }
    }
    return dir;
  })();
  inFlight.set(key, p);
  try {
    return await p;
  } finally {
    inFlight.delete(key);
  }
}

/** Mark a clone as just used, for least-recently-used eviction. */
async function touch(dir: string) {
  const now = new Date();
  await utimes(dir, now, now).catch(() => undefined);
}

/**
 * Keep at most MAX_CACHED_REPOS clones on disk so a public deployment cannot be filled up by
 * opening many repositories. The least recently used clones go first; `keep` and any clone
 * being opened right now are never removed.
 */
async function evictOldClones(keep: string) {
  const reposDir = path.join(cacheDir, "repos");
  const clones: { dir: string; used: number }[] = [];
  for (const owner of await readdir(reposDir).catch(() => [] as string[])) {
    for (const name of await readdir(path.join(reposDir, owner)).catch(() => [] as string[])) {
      const dir = path.join(reposDir, owner, name);
      const s = await stat(dir).catch(() => null);
      if (s?.isDirectory()) clones.push({ dir, used: s.mtimeMs });
    }
  }
  if (clones.length <= MAX_CACHED_REPOS) return;
  const busy = new Set([...inFlight.keys()].map((k) => path.join(reposDir, ...k.split("/"))));
  const victims = clones
    .filter((c) => c.dir !== keep && !busy.has(c.dir))
    .sort((a, b) => a.used - b.used)
    .slice(0, clones.length - MAX_CACHED_REPOS);
  for (const v of victims) await rm(v.dir, { recursive: true, force: true }).catch(() => undefined);
}

/** Size of the clone's object store in KB, from `git count-objects -v`. */
async function packSizeKb(dir: string): Promise<number> {
  try {
    const out = await runGit(dir, ["count-objects", "-v"]);
    const get = (k: string) => Number(out.match(new RegExp(`^${k}: (\\d+)`, "m"))?.[1] ?? 0);
    return get("size") + get("size-pack");
  } catch {
    return 0;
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

export async function explain(owner: string, repo: string, dir: string, file: string, line: number, question?: string, rev?: string, endLine?: number) {
  const gh = github(owner, repo);
  const r = await askGhost({ repoDir: dir, file, line, endLine, question, gh, llm: llmConfigFromEnv(), extraIgnore: OPT_OUT, rev });
  const { gone, mask } = await excludedIn(dir);
  return {
    line,
    ...(r.trace.endLine ? { endLine: r.trace.endLine } : {}),
    assessment: r.assessment,
    // Contributor emails are never sent to the browser.
    ghost: r.ghost ? { name: r.ghost.name, lastSeen: r.ghost.lastSeen } : null,
    mode: r.mode,
    answer: { ...r.answer, sentences: r.answer.sentences.map((s) => ({ ...s, text: mask(s.text) })) },
    evidence: r.evidence.map((e) => ({ ...e, text: mask(e.text), title: e.title ? mask(e.title) : e.title })),
    history: r.trace.history.map((c) => ({
      sha: c.sha,
      author: gone(c.authorName, c.authorEmail) ? OPTED_OUT_NAME : c.authorName,
      date: c.date,
      subject: mask(redactSecrets(c.subject)),
      noise: c.noise,
      noiseReason: c.noiseReason,
    })),
    rateLimited: gh.rateLimited,
  };
}

/**
 * Follow-up spec: one follow-up about the same lines. Nothing is stored; opted-out names are
 * masked exactly as in explain().
 */
export async function followUp(
  owner: string,
  repo: string,
  dir: string,
  p: { file: string; line: number; endLine?: number; rev?: string; intent: FollowUpIntent; question?: string; earlier: string[] },
) {
  const gh = github(owner, repo);
  let r;
  try {
    r = await askFollowUp({ repoDir: dir, gh, llm: llmConfigFromEnv(), extraIgnore: OPT_OUT, ...p });
  } catch (err) {
    const msg = (err as Error).message;
    if (/at most \d+ follow-ups|Ask a question|Unknown follow-up/.test(msg)) throw new UserError(msg);
    throw err;
  }
  const { mask } = await excludedIn(dir);
  return {
    intent: r.intent,
    asked: r.asked,
    mode: r.mode,
    related: r.related,
    note: r.note,
    newIds: r.newIds,
    answer: { ...r.answer, sentences: r.answer.sentences.map((s) => ({ ...s, text: mask(s.text) })) },
    evidence: r.evidence.map((e) => ({ ...e, text: mask(e.text), title: e.title ? mask(e.title) : e.title })),
    rateLimited: r.rateLimited,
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
  return { ...maskReport(report, mask), number };
}

function maskReport(report: ChangeReport, mask: (t: string) => string): ChangeReport {
  return {
    ...report,
    findings: report.findings.map((f) => ({
      ...f,
      headline: mask(f.headline),
      commit: { ...f.commit, subject: mask(f.commit.subject), body: mask(f.commit.body) },
      signals: f.signals.map((s) => ({ ...s, label: mask(s.label), detail: mask(s.detail) })),
      priorityReason: mask(f.priorityReason),
      evidenceReason: mask(f.evidenceReason),
    })),
  };
}

/** Change check for a compare range "base...head" (range-and-compare spec, Req 2). */
export async function checkCompare(
  owner: string,
  repo: string,
  dir: string,
  spec: { base: string; head: string },
  onProgress: (stage: string, detail?: string) => void,
): Promise<ChangeReport & { compare: string }> {
  onProgress("fetch", `${spec.base}...${spec.head}`);
  let range;
  try {
    range = await resolveCompare(dir, spec.base, spec.head);
  } catch (err) {
    throw new UserError((err as Error).message, 404);
  }
  const { mask } = await excludedIn(dir);
  const report = await checkChange({ repoDir: dir, base: range.base, head: range.head, gh: github(owner, repo), extraIgnore: OPT_OUT, onProgress });
  return { ...maskReport(report, mask), compare: `${spec.base}...${spec.head}` };
}

/** Where a github.com blob link points in the clone (github-deep-link spec, Req 3). */
export async function resolveLink(dir: string, rest: string) {
  try {
    return await resolveBlob(dir, rest);
  } catch (err) {
    throw new UserError((err as Error).message, 400);
  }
}

/** Handover spec, Req 3: a cited note for one contributor. */
export async function handoverNote(owner: string, repo: string, dir: string, person: string, days: number) {
  const stats = await repoStats(dir);
  const ignore = await readIgnoreList(dir);
  for (const x of OPT_OUT) ignore.add(x);
  try {
    const note = await buildHandover({ repoDir: dir, stats, person, gh: github(owner, repo), ignore, departedAfterDays: days });
    const { mask } = await excludedIn(dir);
    return { ...note, markdown: mask(note.markdown) };
  } catch (err) {
    if (err instanceof HandoverError) throw new UserError(err.message, err.code === "NOT_FOUND" ? 404 : 403);
    throw err;
  }
}

const FEEDBACK_MAX_BYTES = Number(process.env.FEEDBACK_MAX_BYTES ?? 5_000_000);

export interface FeedbackEntry {
  repo: string;
  target: string;
  commit: string;
  policy: string;
  verdict: "useful" | "noisy" | "incorrect" | "missing";
  reason?: string;
}

/**
 * Range-and-compare spec, Req 3: keep exactly these fields and the time. No address, no code,
 * no names. The file is capped; when it is full, feedback is refused rather than rotated.
 */
export async function recordFeedback(entry: FeedbackEntry): Promise<void> {
  const dir = path.join(cacheDir, "feedback");
  const file = path.join(dir, "feedback.jsonl");
  await mkdir(dir, { recursive: true });
  const size = (await stat(file).catch(() => null))?.size ?? 0;
  if (size > FEEDBACK_MAX_BYTES) throw new UserError("Feedback storage is full for now. Thank you anyway.", 503);
  const line = { at: new Date().toISOString(), ...entry, ...(entry.reason ? { reason: redactSecrets(entry.reason) } : {}) };
  await appendFile(file, JSON.stringify(line) + "\n", "utf8");
}

export { RISK_POLICY };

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

async function repoStats(dir: string): Promise<RepoStats> {
  const sha = (await runGit(dir, ["rev-parse", "HEAD"])).trim();
  let entry = statsCache.get(dir);
  if (!entry || entry.sha !== sha) {
    entry = { sha, stats: await collectRepoStats(dir) };
    statsCache.set(dir, entry);
  }
  return entry.stats;
}

export async function contributorReport(dir: string, days: number) {
  const entry = { stats: await repoStats(dir) };
  const { gone } = await excludedIn(dir);
  return {
    headDate: entry.stats.headDate,
    // Handover spec, Req 1.2: every ownership number states the history it came from.
    window: { from: entry.stats.firstDate, to: entry.stats.headDate, commits: entry.stats.commits, inactiveAfterDays: days },
    ghosts: ghostsFrom(entry.stats, days)
      .slice(0, 60)
      .map(({ email, ...g }) => (gone(g.name, email) ? { ...g, name: OPTED_OUT_NAME } : g)),
    hauntedFiles: hauntedFilesFrom(entry.stats, { departedAfterDays: days, limit: 60 }).map((file) => ({
      ...file,
      authors: file.authors.map((a) => (gone(a.name) ? { ...a, name: OPTED_OUT_NAME } : a)),
      candidate: file.candidate && gone(file.candidate.name) ? null : file.candidate,
    })),
  };
}

