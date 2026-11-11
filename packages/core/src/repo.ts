import { execFile } from "node:child_process";
import { mkdir, stat, utimes } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { runGit } from "./git";

const execFileAsync = promisify(execFile);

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
    await execFileAsync("git", ["clone", "--quiet", "--no-tags", "--single-branch", `https://github.com/${owner}/${repo}.git`, dir], {
      timeout,
      windowsHide: true,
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
