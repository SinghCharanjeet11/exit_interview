#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import path from "node:path";
import { mdCode, mdFence, mdText } from "@exit-interview/core/markdown";
import {
  askFollowUp,
  askGhost,
  buildHandover,
  checkChange,
  collectRepoStats,
  ensureRepo,
  FOLLOW_UP_INTENTS,
  MAX_FOLLOW_UPS,
  ghostsFrom,
  GitHubClient,
  hauntedFilesFrom,
  llmConfigFromEnv,
  MAX_RANGE,
  parseCompareSpec,
  parsePullRef,
  renderAnswerMarkdown,
  renderChangeMarkdown,
  renderFollowUpMarkdown,
  resolveCompare,
  resolvePullRequest,
  resolveRepo,
  traceLine,
  type RepoStats,
} from "@exit-interview/core";

const cacheDir = path.resolve(process.env.EXIT_INTERVIEW_CACHE_DIR ?? path.join(process.cwd(), ".exit-interview-cache"));

const server = new McpServer({ name: "exit-interview", version: "0.2.0" });

const repoArg = z.string().describe('GitHub "owner/repo", a GitHub URL, or an absolute path to a local git repository.');
const inactiveArg = z
  .number()
  .int()
  .min(1)
  .optional()
  .describe("Days without a commit, before the latest commit, after which someone counts as inactive. Default 180.");

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const fail = (err: unknown) => ({ ...text(`Error: ${err instanceof Error ? err.message : String(err)}`), isError: true });
const optOut = () => (process.env.OPT_OUT_LIST ?? "").split(",").map((s) => s.trim()).filter(Boolean);

function ghFor(owner: string | null, repo: string | null) {
  return owner && repo ? new GitHubClient(owner, repo, { token: process.env.GITHUB_TOKEN, cacheDir }) : null;
}

/** Handover spec, Req 1.2: every ownership answer says which history it came from. */
function windowNote(stats: RepoStats, days = 180) {
  return `_From ${stats.commits} commits between ${stats.firstDate.slice(0, 10)} and ${stats.headDate.slice(0, 10)}. Inactive means no commit in the ${days} days before the latest one; it doesn't say whether someone left the project._`;
}

server.registerTool(
  "explain_line",
  {
    title: "Explain a line or a range",
    description:
      "Explain WHY a line (or a block of up to 80 lines) is written the way it is, using the commits, pull requests, reviews and issues behind it. " +
      "Every sentence is cited; the answer carries an evidence label (strong, partial, weak, unavailable) and lists what history can't tell.",
    inputSchema: {
      repo: repoArg,
      file: z.string().describe("Path of the file, relative to the repository root."),
      line: z.number().int().min(1).describe("1-based line number (first line of a range)."),
      endLine: z.number().int().min(1).optional().describe(`Last line of a range, at most ${MAX_RANGE} lines in all.`),
      question: z.string().optional().describe("Optional question. Defaults to: why is this written this way?"),
    },
  },
  async ({ repo, file, line, endLine, question }) => {
    try {
      const r = await resolveRepo(repo, cacheDir);
      const result = await askGhost({ repoDir: r.dir, file, line, endLine, question, gh: ghFor(r.owner, r.repo), llm: llmConfigFromEnv(), extraIgnore: optOut() });
      return text(renderAnswerMarkdown(result));
    } catch (err) {
      return fail(err);
    }
  },
);

server.registerTool(
  "follow_up",
  {
    title: "Follow up on an explanation",
    description:
      "Ask one more thing about the same line or range after explain_line, answered only from its history: " +
      '"discussion" (every comment on the linked issues and pull requests), "before" (the code each change replaced), ' +
      '"reviews" (what reviewers said, or that nobody did), "earlier" (older changes to the same lines), or "question" with your own question. ' +
      "Every sentence is cited with the same source ids as explain_line. If history doesn't answer, it says so instead of guessing.",
    inputSchema: {
      repo: repoArg,
      file: z.string().describe("Path of the file, relative to the repository root."),
      line: z.number().int().min(1).describe("1-based line number (first line of a range)."),
      endLine: z.number().int().min(1).optional().describe(`Last line of a range, at most ${MAX_RANGE} lines in all.`),
      intent: z.enum(FOLLOW_UP_INTENTS).describe('Which follow-up. Use "question" together with the question field.'),
      question: z.string().max(500).optional().describe('Your question, when intent is "question".'),
      earlier: z
        .array(z.string().max(300))
        .max(MAX_FOLLOW_UPS - 1)
        .optional()
        .describe("Questions already asked about these lines in this conversation, oldest first. Earlier answers are never needed."),
    },
  },
  async ({ repo, file, line, endLine, intent, question, earlier }) => {
    try {
      const r = await resolveRepo(repo, cacheDir);
      const result = await askFollowUp({ repoDir: r.dir, file, line, endLine, intent, question, earlier, gh: ghFor(r.owner, r.repo), llm: llmConfigFromEnv(), extraIgnore: optOut() });
      return text(renderFollowUpMarkdown(result, endLine && endLine > line ? `${file}:${line}-${endLine}` : `${file}:${line}`));
    } catch (err) {
      return fail(err);
    }
  },
);

server.registerTool(
  "trace_line",
  {
    title: "Trace a line",
    description: "List every commit that changed a line or range, marking formatting, rename and merge commits as noise.",
    inputSchema: { repo: repoArg, file: z.string(), line: z.number().int().min(1), endLine: z.number().int().min(1).optional() },
  },
  async ({ repo, file, line, endLine }) => {
    try {
      const r = await resolveRepo(repo, cacheDir);
      const t = await traceLine(r.dir, file, line, { endLine });
      const rows = t.history.map(
        (c) => `- \`${c.sha.slice(0, 7)}\` ${c.date.slice(0, 10)} ${mdText(c.authorName)}: ${mdText(c.subject)}${c.noise ? ` _(noise: ${mdText(c.noiseReason ?? "")})_` : ""}`,
      );
      const where = t.endLine ? `${t.file}:${t.line}-${t.endLine}` : `${t.file}:${t.line}`;
      return text([`### History of ${mdCode(where)}`, ...mdFence(t.text), ...rows].join("\n"));
    } catch (err) {
      return fail(err);
    }
  },
);

server.registerTool(
  "files_at_risk",
  {
    title: "Files at risk",
    description:
      "Rank files by how much of them was written by inactive contributors, with a bus factor and a candidate reviewer (the active contributor who wrote the most of it) per file.",
    inputSchema: { repo: repoArg, limit: z.number().int().min(1).max(100).optional(), departedAfterDays: inactiveArg },
  },
  async ({ repo, limit, departedAfterDays }) => {
    try {
      const r = await resolveRepo(repo, cacheDir);
      const stats = await collectRepoStats(r.dir);
      const files = hauntedFilesFrom(stats, { limit: limit ?? 15, departedAfterDays });
      const rows = files.map(
        (f) =>
          `| \`${f.file}\` | ${(f.departedShare * 100).toFixed(0)}% | ${f.busFactor} | ${f.authors
            .slice(0, 3)
            .map((a) => `${a.name}${a.departed ? " (inactive)" : ""}`)
            .join(", ")} | ${f.candidate ? `${f.candidate.name} (${(f.candidate.share * 100).toFixed(0)}%)` : "nobody active"} |`,
      );
      return text(
        [
          "| File | Written by inactive contributors | Bus factor | Main authors | Candidate reviewer |",
          "| --- | --- | --- | --- | --- |",
          ...rows,
          "",
          windowNote(stats, departedAfterDays),
          "_A candidate reviewer is based on commits, not a confirmed expert._",
        ].join("\n"),
      );
    } catch (err) {
      return fail(err);
    }
  },
);

server.registerTool(
  "list_contributors",
  {
    title: "List contributors",
    description: "List contributors with their era, commit count and whether they are still committing.",
    inputSchema: { repo: repoArg, departedAfterDays: inactiveArg },
  },
  async ({ repo, departedAfterDays }) => {
    try {
      const r = await resolveRepo(repo, cacheDir);
      const stats = await collectRepoStats(r.dir);
      const ghosts = ghostsFrom(stats, departedAfterDays).slice(0, 25);
      const rows = ghosts.map(
        (g) =>
          `| ${g.name}${g.departed ? " (inactive)" : ""} | ${g.firstCommit.slice(0, 10)} → ${g.lastCommit.slice(0, 10)} | ${g.commits} | ${g.topFiles
            .slice(0, 2)
            .map((f) => `\`${f.file}\``)
            .join(", ")} |`,
      );
      return text(["| Contributor | Active | Commits | Top files |", "| --- | --- | --- | --- |", ...rows, "", windowNote(stats, departedAfterDays)].join("\n"));
    } catch (err) {
      return fail(err);
    }
  },
);

server.registerTool(
  "handover_note",
  {
    title: "Handover note",
    description:
      "Write a cited handover note for one contributor: the files they hold, the documented reasons behind their changes, the files with no recorded reason, " +
      "and active candidates who could take them over. Built from history only, without a language model.",
    inputSchema: {
      repo: repoArg,
      person: z.string().min(1).max(120).describe("The contributor's name as it appears in commits."),
      departedAfterDays: inactiveArg,
    },
  },
  async ({ repo, person, departedAfterDays }) => {
    try {
      const r = await resolveRepo(repo, cacheDir);
      const note = await buildHandover({
        repoDir: r.dir,
        stats: await collectRepoStats(r.dir),
        person,
        gh: ghFor(r.owner, r.repo),
        slug: r.owner && r.repo ? { owner: r.owner, repo: r.repo } : null,
        ignore: new Set(optOut().map((s) => s.toLowerCase())),
        departedAfterDays,
      });
      return text(note.markdown);
    } catch (err) {
      return fail(err);
    }
  },
);

server.registerTool(
  "check_change",
  {
    title: "Before you delete it",
    description:
      "Check a change for removed or rewritten lines that were written for a documented reason (a linked issue, pull request or explained commit). " +
      "Each warning has a priority and an evidence label from fixed rules, the signals that made it fire, what to check before merging and what isn't known. " +
      "Give a local repository path to check its uncommitted edits, a GitHub pull request (URL or owner/repo#N), or a comparison such as main...feature. " +
      "Call this before committing a clean-up, and when reviewing a pull request. No warning never means the change is safe.",
    inputSchema: {
      repo: repoArg.optional().describe('Local repository path (checks uncommitted edits against HEAD), or "owner/repo" together with `pr` or `compare`.'),
      pr: z
        .union([z.string(), z.number().int().min(1)])
        .optional()
        .describe('Pull request: a GitHub URL, "owner/repo#N", or a number when `repo` names the GitHub repository.'),
      compare: z.string().optional().describe('Two branches, tags or commits of `repo`, like "main...feature".'),
    },
  },
  async ({ repo, pr, compare }) => {
    try {
      const extraIgnore = optOut();
      if (compare !== undefined) {
        if (!repo) throw new Error("Give `repo` together with `compare`.");
        const spec = parseCompareSpec(compare);
        if (!spec) throw new Error('Use two branches or commits like "main...feature".');
        const r = await resolveRepo(repo, cacheDir);
        const range = await resolveCompare(r.dir, spec.base, spec.head);
        const report = await checkChange({ repoDir: r.dir, base: range.base, head: range.head, gh: ghFor(r.owner, r.repo), extraIgnore });
        return text(renderChangeMarkdown(report, { title: `Before you merge ${spec.base}...${spec.head}` }));
      }
      if (pr !== undefined) {
        const parsed = typeof pr === "number" || /^\d+$/.test(String(pr)) ? null : parsePullRef(String(pr));
        let owner = parsed?.owner ?? null;
        let name = parsed?.repo ?? null;
        let dir: string;
        if (!parsed) {
          if (!repo) throw new Error("Give `repo` with a pull request number, or a full pull request URL.");
          const r = await resolveRepo(repo, cacheDir);
          dir = r.dir;
          owner = r.owner;
          name = r.repo;
        } else {
          dir = await ensureRepo(parsed.owner, parsed.repo, { cacheDir });
        }
        const number = parsed?.number ?? Number(pr);
        const range = await resolvePullRequest(dir, number);
        const report = await checkChange({ repoDir: dir, base: range.base, head: range.head, gh: ghFor(owner, name), extraIgnore });
        return text(renderChangeMarkdown(report, { title: `Before you merge #${number}` }));
      }
      if (!repo) throw new Error("Give a local repository path, a pull request or a comparison.");
      const r = await resolveRepo(repo, cacheDir);
      const report = await checkChange({ repoDir: r.dir, gh: ghFor(r.owner, r.repo), slug: r.owner && r.repo ? { owner: r.owner, repo: r.repo } : null, extraIgnore });
      return text(renderChangeMarkdown(report));
    } catch (err) {
      return fail(err);
    }
  },
);

await server.connect(new StdioServerTransport());
