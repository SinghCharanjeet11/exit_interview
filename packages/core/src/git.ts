import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { TraceError } from "./types";

const execFileAsync = promisify(execFile);

/** Evidence trust spec, Req 6.1: git never prompts, pages or opens an editor. */
export const SAFE_GIT_ENV: NodeJS.ProcessEnv = {
  ...process.env,
  GIT_TERMINAL_PROMPT: "0",
  GIT_ASKPASS: "",
  SSH_ASKPASS: "",
  GIT_PAGER: "cat",
  GIT_EDITOR: ":",
  GCM_INTERACTIVE: "never",
};

export interface RunGitOptions {
  timeoutMs?: number;
  maxBufferBytes?: number;
}

/**
 * Run git with an argument vector. Never goes through a shell, so user input
 * cannot inject commands.
 */
export async function runGit(repoDir: string, args: string[], opts: RunGitOptions = {}): Promise<string> {
  try {
    const { stdout } = await execFileAsync("git", ["-C", repoDir, "-c", "core.quotepath=off", ...args], {
      timeout: opts.timeoutMs ?? 60_000,
      maxBuffer: opts.maxBufferBytes ?? 64 * 1024 * 1024,
      windowsHide: true,
      encoding: "utf8",
      // Never wait for a password prompt, and never run a pager or an editor.
      env: SAFE_GIT_ENV,
    });
    return stdout;
  } catch (err) {
    const e = err as { stderr?: string; message: string };
    throw new TraceError("GIT_FAILED", (e.stderr || e.message).trim().split("\n")[0] ?? "git failed");
  }
}

/** Resolve a repo-relative path and make sure it cannot escape the repository. */
export function assertInsideRepo(repoDir: string, file: string): string {
  if (!file || file.includes("\0")) {
    throw new TraceError("PATH_OUTSIDE_REPO", "File path is empty or invalid.");
  }
  const root = path.resolve(repoDir);
  const resolved = path.resolve(root, file);
  const rel = path.relative(root, resolved);
  if (rel === "" || rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new TraceError("PATH_OUTSIDE_REPO", `"${file}" is outside the repository.`);
  }
  // git wants forward slashes
  return rel.split(path.sep).join("/");
}

/** Read a file's contents at a revision. */
export async function showFile(repoDir: string, rev: string, file: string): Promise<string> {
  try {
    return await runGit(repoDir, ["show", `${rev}:${file}`]);
  } catch {
    throw new TraceError("FILE_NOT_FOUND", `"${file}" does not exist at ${rev}.`);
  }
}

export async function headDate(repoDir: string): Promise<string> {
  return (await runGit(repoDir, ["log", "-1", "--format=%aI"])).trim();
}
