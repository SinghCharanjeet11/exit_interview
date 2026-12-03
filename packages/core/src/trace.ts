import { assertInsideRepo, runGit, showFile } from "./git";
import { classifyCommit } from "./noise";
import { TraceError, type CommitInfo, type LineChange, type LineTrace, type TracedCommit } from "./types";

const RS = "\x1e"; // record separator: starts each commit
const US = "\x1f"; // unit separator: between header fields
const GS = "\x1d"; // group separator: ends the header, patch follows

const FORMAT = `${RS}%H${US}%P${US}%an${US}%ae${US}%aI${US}%s${US}%b${GS}`;

export interface ParsedLogEntry {
  commit: CommitInfo;
  change: LineChange;
}

/** Parse `git log -L` output produced with FORMAT. Exported for testing. */
export function parseLineLog(output: string): ParsedLogEntry[] {
  const entries: ParsedLogEntry[] = [];
  for (const record of output.split(RS)) {
    if (!record.trim()) continue;
    const end = record.indexOf(GS);
    if (end < 0) continue;
    const [sha = "", parents = "", authorName = "", authorEmail = "", date = "", subject = "", body = ""] = record
      .slice(0, end)
      .split(US);
    const patch = record.slice(end + 1);
    entries.push({
      commit: {
        sha,
        parents: parents.trim() ? parents.trim().split(" ") : [],
        authorName,
        authorEmail,
        date,
        subject,
        body: body.trim(),
      },
      change: parsePatch(patch),
    });
  }
  return entries;
}

/** Pull the removed/added lines out of a unified diff hunk. */
export function parsePatch(patch: string): LineChange {
  const removed: string[] = [];
  const added: string[] = [];
  let inHunk = false;
  for (const line of patch.split("\n")) {
    if (line.startsWith("@@")) {
      inHunk = true;
      continue;
    }
    if (!inHunk) continue;
    if (line.startsWith("diff --git")) {
      inHunk = false;
      continue;
    }
    if (line.startsWith("-") && !line.startsWith("---")) removed.push(line.slice(1));
    else if (line.startsWith("+") && !line.startsWith("+++")) added.push(line.slice(1));
  }
  return { removed, added };
}

/** Longest range that can be explained at once. */
export const MAX_RANGE = 80;

export interface TraceOptions {
  rev?: string;
  /** Lines of context on each side of the target line. Default 0. */
  context?: number;
  /** Trace the range line..endLine instead of one line (at most MAX_RANGE lines). */
  endLine?: number;
  maxCommits?: number;
}

/**
 * Follow one line back through history and separate meaningful commits from noise.
 * Requirements 1.1–1.4, 2.1–2.4.
 */
export async function traceLine(repoDir: string, file: string, line: number, opts: TraceOptions = {}): Promise<LineTrace> {
  const rel = assertInsideRepo(repoDir, file);
  const rev = opts.rev ?? "HEAD";
  const content = await showFile(repoDir, rev, rel);
  const lines = content.split("\n");
  if (lines.at(-1) === "") lines.pop();

  if (!Number.isInteger(line) || line < 1 || line > lines.length) {
    throw new TraceError("LINE_OUT_OF_RANGE", `Line ${line} is outside 1–${lines.length} in ${rel}.`);
  }
  const ranged = opts.endLine !== undefined && opts.endLine !== line;
  if (ranged) {
    const e = opts.endLine!;
    if (!Number.isInteger(e) || e < line || e > lines.length || e - line + 1 > MAX_RANGE) {
      throw new TraceError("LINE_OUT_OF_RANGE", `Lines ${line}–${e} must be inside 1–${lines.length} in ${rel} and at most ${MAX_RANGE} lines long.`);
    }
  }
  const ctx = ranged ? 0 : Math.max(0, opts.context ?? 0);
  const start = Math.max(1, line - ctx);
  const end = ranged ? opts.endLine! : Math.min(lines.length, line + ctx);

  const output = await runGit(repoDir, [
    "log",
    `--format=${FORMAT}`,
    `-L${start},${end}:${rel}`,
    `--max-count=${opts.maxCommits ?? 50}`,
    "--no-color",
    rev,
  ]);

  const history: TracedCommit[] = parseLineLog(output).map(({ commit, change }) => {
    const c = classifyCommit(commit, change);
    return { ...commit, change, noise: c.noise, noiseReason: c.reason };
  });

  let meaningful = history.filter((c) => !c.noise);
  // Requirement 2.4: if everything is noise, fall back to the newest commit.
  if (meaningful.length === 0 && history.length > 0) meaningful = [history[0]!];

  return {
    file: rel,
    line,
    ...(ranged ? { endLine: end } : {}),
    text: ranged ? lines.slice(line - 1, end).join("\n") : (lines[line - 1] ?? ""),
    history,
    meaningful,
    origin: meaningful.at(-1) ?? null,
    latest: meaningful[0] ?? null,
  };
}
