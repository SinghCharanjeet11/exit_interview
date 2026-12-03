#!/usr/bin/env tsx
/**
 * scripts/why.ts — ask why a line exists, from the terminal.
 *
 * Usage:
 *   npm run why -- <owner/repo | local-path> <file> <line | from-to> [question]
 *   npm run why -- <owner/repo | local-path> <file> <line | from-to> [question] --json
 *
 * Requirements 3.1–3.5 (model-answers spec):
 *   3.1  Prints the answer with its citations and a numbered source list.
 *   3.2  Uses the same engine (askGhost) as the web app and the MCP server,
 *        including opt-outs from .exitinterview-ignore.
 *   3.3  Prints a usage line and exits with code 2 when arguments are missing/invalid.
 *   3.4  Prints the reason and exits with code 1 when the line cannot be traced.
 *   3.5  --json prints the raw result as JSON instead of text.
 */
import path from "node:path";
import { askGhost, GitHubClient, llmConfigFromEnv, MAX_RANGE, renderAnswerMarkdown, resolveRepo, TraceError } from "@exit-interview/core";

const USAGE = `Usage: npm run why -- <owner/repo | local-path> <file> <line | from-to> [question] [--json]

Arguments:
  owner/repo   A public GitHub repository (e.g. expressjs/cors) or an absolute
               path to a local git repository.
  file         Path to the file, relative to the repository root.
  line         Line number (integer ≥ 1), or a range like 12-20 (at most ${MAX_RANGE} lines).
  question     Optional question to ask about the line. Defaults to
               "Why is this line written this way?"

Options:
  --json       Print the raw SeanceResult as JSON instead of formatted text.
`;

function usage(msg?: string): never {
  if (msg) process.stderr.write(`error: ${msg}\n\n`);
  process.stderr.write(USAGE);
  process.exit(2);
}

// ── parse arguments ──────────────────────────────────────────────────────────

const rawArgs = process.argv.slice(2);
const jsonFlag = rawArgs.includes("--json");
const args = rawArgs.filter((a) => a !== "--json");

if (args.length < 3) usage("at least three arguments are required (repo, file, line).");

const [repoArg, fileArg, lineArg, ...rest] = args;
const questionArg = rest.join(" ").trim() || undefined;

if (!repoArg || !fileArg || !lineArg) usage("repo, file and line are all required.");

const range = /^(\d+)(?:-(\d+))?$/.exec(lineArg!);
const lineNum = range ? Number(range[1]) : NaN;
const endNum = range?.[2] ? Number(range[2]) : undefined;
if (!Number.isInteger(lineNum) || lineNum < 1) {
  usage(`"${lineArg}" is not a valid line number; use a positive integer or a range like 12-20.`);
}
if (endNum !== undefined && (endNum < lineNum || endNum - lineNum + 1 > MAX_RANGE)) {
  usage(`"${lineArg}" is not a valid range; go top to bottom, at most ${MAX_RANGE} lines.`);
}

// ── resolve repository ───────────────────────────────────────────────────────

const cacheDir = process.env.EXIT_INTERVIEW_CACHE_DIR
  ? path.resolve(process.env.EXIT_INTERVIEW_CACHE_DIR)
  : path.join(process.cwd(), ".exit-interview-cache");

let dir: string;
let owner: string | null = null;
let repo: string | null = null;

try {
  const resolved = await resolveRepo(repoArg!, cacheDir);
  dir = resolved.dir;
  owner = resolved.owner;
  repo = resolved.repo;
} catch (err) {
  process.stderr.write(`error: could not open repository "${repoArg}": ${(err as Error).message}\n`);
  process.exit(1);
}

// Build a GitHub client when we have owner/repo credentials.
const gh =
  owner && repo
    ? new GitHubClient(owner, repo, { token: process.env.GITHUB_TOKEN, cacheDir })
    : null;

const llm = llmConfigFromEnv();

// ── run askGhost ─────────────────────────────────────────────────────────────

let result: Awaited<ReturnType<typeof askGhost>>;
try {
  result = await askGhost({
    repoDir: dir,
    file: fileArg!,
    line: lineNum,
    endLine: endNum && endNum > lineNum ? endNum : undefined,
    question: questionArg,
    gh,
    llm,
    extraIgnore: (process.env.OPT_OUT_LIST ?? "").split(","),
  });
} catch (err) {
  if (err instanceof TraceError) {
    process.stderr.write(`${err.message}\n`);
    process.exit(1);
  }
  // Any other error is unexpected; propagate.
  throw err;
}

// ── output ───────────────────────────────────────────────────────────────────

if (jsonFlag) {
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  process.exit(0);
}

// Text output: the same Markdown the MCP server returns (evidence label, cited sentences,
// what history can't tell, and every source with why it is there).
process.stdout.write(`
${renderAnswerMarkdown(result)}

`);
