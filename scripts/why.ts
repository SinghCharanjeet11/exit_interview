#!/usr/bin/env tsx
/**
 * scripts/why.ts — ask why a line exists, from the terminal.
 *
 * Usage:
 *   npm run why -- <owner/repo | local-path> <file> <line> [question]
 *   npm run why -- <owner/repo | local-path> <file> <line> [question] --json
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
import { askGhost, GitHubClient, llmConfigFromEnv, parseRepoSlug, TraceError, isValidSlug } from "@exit-interview/core";
import { resolveRepo } from "@exit-interview/core";

const USAGE = `Usage: npm run why -- <owner/repo | local-path> <file> <line> [question] [--json]

Arguments:
  owner/repo   A public GitHub repository (e.g. expressjs/cors) or an absolute
               path to a local git repository.
  file         Path to the file, relative to the repository root.
  line         Line number (integer ≥ 1).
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

const lineNum = parseInt(lineArg!, 10);
if (!Number.isInteger(lineNum) || lineNum < 1) {
  usage(`"${lineArg}" is not a valid line number; use a positive integer.`);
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
    question: questionArg,
    gh,
    llm,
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

// Text output: answer sentences, then numbered sources.
const { answer, evidence, mode, trace } = result;

process.stdout.write(`\nLine ${lineNum} of ${fileArg}\n`);
if (result.ghost) {
  const when = new Date(result.ghost.lastSeen).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
  process.stdout.write(`Written by ${result.ghost.name} in ${when}\n`);
}
process.stdout.write(`${"─".repeat(60)}\n`);

if (answer.silent) {
  process.stdout.write("No commit, review or issue explains this line yet.\n");
} else {
  for (const sentence of answer.sentences) {
    // Req 3.1: every sentence keeps its citations.
    process.stdout.write(`${sentence.text} ${sentence.cites.map((c) => `[${c}]`).join("")}\n`);
  }
}

process.stdout.write(`\nMode: ${mode}\n`);

if (evidence.length > 0) {
  process.stdout.write(`\nSources:\n`);
  for (const e of evidence) {
    process.stdout.write(`  [${e.id}] ${e.author} · ${e.date.slice(0, 10)} · ${e.url}\n`);
    if (e.title) {
      const short = e.title.slice(0, 100);
      process.stdout.write(`       ${short}\n`);
    }
  }
}

process.stdout.write("\n");
