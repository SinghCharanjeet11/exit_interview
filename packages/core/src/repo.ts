import { execFile } from "node:child_process";
import { mkdir, stat, utimes } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { runGit, SAFE_GIT_ENV } from "./git";

const execFileAsync = promisify(execFile);

/** Options for cloning a repository nobody has vetted. */
export const HARDENED_CLONE_ARGS = [
  "--quiet",
  "--no-tags",
  "--single-branch",
  "--config",
  "core.symlinks=false",
  "--config",
  "core.hooksPath=/dev/null",
  "--config",
  "protocol.file.allow=never",
  "--config",
  "submodule.recurse=false",
];

const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO = /^[A-Za-z0-9._-]{1,100}$/;

export function isValidSlug(owner: string, repo: string): boolean {
  return OWNER.test(owner) && REPO.test(repo) && repo !== "." && repo !== "..";
}

export interface EnsureRepoOptions {
  cacheDir: string;
  /** Minimum minutes between fetches. Default 10. */
  refreshMinutes?: number;
  timeoutMs?: number;
}

/**
 * Clone a public GitHub repository into the cache, or fetch updates if the clone
 * is older than `refreshMinutes`. Returns the working directory.
 */
export async function ensureRepo(owner: string, repo: string, opts: EnsureRepoOptions): Promise<string> {
  if (!isValidSlug(owner, repo)) throw new Error(`"${owner}/${repo}" is not a valid GitHub repository name.`);
  const dir = path.resolve(opts.cacheDir, "repos", owner.toLowerCase(), repo.toLowerCase());
  const marker = path.join(dir, ".git", "FETCH_HEAD");
  const timeout = opts.timeoutMs ?? 5 * 60_000;

  let exists = false;
  try {
    await stat(path.join(dir, ".git"));
    exists = true;
  } catch {
    /* not cloned yet */
  }

  if (!exists) {
    await mkdir(path.dirname(dir), { recursive: true });
    // Evidence trust spec, Req 6.1: an untrusted repository can't plant symlinks or hooks, and is
    // never built or run. Only `git show` and `git log` ever read it.
    await execFileAsync("git", ["clone", ...HARDENED_CLONE_ARGS, `https://github.com/${owner}/${repo}.git`, dir], {
      timeout,
      windowsHide: true,
      env: SAFE_GIT_ENV,
    });
    return dir;
  }

  const refreshMs = (opts.refreshMinutes ?? 10) * 60_000;
  let last = 0;
  try {
    last = (await stat(marker)).mtimeMs;
  } catch {
    /* never fetched */
  }
  if (Date.now() - last > refreshMs) {
    try {
      await runGit(dir, ["fetch", "--quiet", "--no-tags", "origin"], { timeoutMs: timeout });
      await runGit(dir, ["reset", "--quiet", "--hard", "FETCH_HEAD"]);
      const now = new Date();
      await utimes(marker, now, now).catch(() => undefined);
    } catch {
      /* offline: keep using the cached clone */
    }
  }
  return dir;
}

export interface ResolvedRepo {
  dir: string;
  owner: string | null;
  repo: string | null;
}

/** Read "owner/repo" from a local clone's origin remote, if it points at GitHub. */
export async function githubSlugOf(dir: string): Promise<{ owner: string; repo: string } | null> {
  try {
    const url = (await runGit(dir, ["remote", "get-url", "origin"])).trim();
    const m = url.match(/github\.com[:/]([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?$/i);
    return m && m[1] && m[2] ? { owner: m[1], repo: m[2] } : null;
  } catch {
    return null;
  }
}

/**
 * Accept either "owner/repo" (or a GitHub URL), cloned into the cache, or an absolute
 * path to a local git repository, e.g. the workspace open in the editor.
 */
export async function resolveRepo(input: string, cacheDir: string): Promise<ResolvedRepo> {
  const trimmed = input.trim();
  if (path.isAbsolute(trimmed)) {
    await stat(path.join(trimmed, ".git"));
    const slug = await githubSlugOf(trimmed);
    return { dir: trimmed, owner: slug?.owner ?? null, repo: slug?.repo ?? null };
  }
  const m =
    trimmed.replace(/\.git$/, "").match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/]+)\/([^/#?]+)/i) ??
    trimmed.match(/^([^/\s]+)\/([^/\s]+)$/);
  if (!m || !m[1] || !m[2]) throw new Error(`Use "owner/repo", a GitHub URL, or an absolute path to a local repository.`);
  const dir = await ensureRepo(m[1], m[2], { cacheDir });
  return { dir, owner: m[1], repo: m[2] };
}
