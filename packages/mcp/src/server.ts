#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import path from "node:path";
import {
  askGhost,
  checkChange,
  ensureRepo,
  parsePullRef,
  renderChangeMarkdown,
  resolvePullRequest,
  collectRepoStats,
  ghostsFrom,
  GitHubClient,
  hauntedFilesFrom,
  llmConfigFromEnv,
  resolveRepo,
  SILENT_TEXT,
  traceLine,
  type SeanceResult,
} from "@exit-interview/core";

const cacheDir = path.resolve(process.env.EXIT_INTERVIEW_CACHE_DIR ?? path.join(process.cwd(), ".exit-interview-cache"));

const server = new McpServer({ name: "exit-interview", version: "0.1.0" });

const repoArg = z
  .string()
  .describe('GitHub "owner/repo", a GitHub URL, or an absolute path to a local git repository.');

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const fail = (err: unknown) => ({ ...text(`Error: ${err instanceof Error ? err.message : String(err)}`), isError: true });

function ghFor(owner: string | null, repo: string | null) {
  return owner && repo ? new GitHubClient(owner, repo, { token: process.env.GITHUB_TOKEN, cacheDir }) : null;
}

function renderAnswer(r: SeanceResult): string {
  const who = r.ghost ? ` · last changed with intent by **${r.ghost.name}**, ${r.ghost.lastSeen.slice(0, 10)}` : "";
  const lines = [`### Why \`${r.trace.file}:${r.trace.line}\` is written this way${who}`, "", "```", r.trace.text, "```", ""];
  if (r.answer.silent) lines.push(`_${SILENT_TEXT}_`);
  else for (const s of r.answer.sentences) lines.push(`${s.text} ${s.cites.map((c) => `[${c}]`).join("")}`);
  lines.push("", "#### Evidence");
  for (const e of r.evidence) lines.push(`- [${e.id}] ${e.kind} by ${e.author}, ${e.date.slice(0, 10)}: [${e.title ?? e.url}](${e.url})`);
  lines.push("", `_AI summary of public history (${r.mode} mode). Every sentence is checked against the cited evidence._`);
  return lines.join("\n");
}

server.registerTool(
  "explain_line",
  {
    title: "Explain a line",
    description:
      "Explain WHY a line of code is written the way it is, using the commits, pull requests, reviews and issues behind it. Every sentence is cited.",
    inputSchema: {
      repo: repoArg,
      file: z.string().describe("Path of the file, relative to the repository root."),
      line: z.number().int().min(1).describe("1-based line number."),
      question: z.string().optional().describe("Optional question. Defaults to: why is this line written this way?"),
    },
  },
  async ({ repo, file, line, question }) => {
    try {
      const r = await resolveRepo(repo, cacheDir);
      const result = await askGhost({ repoDir: r.dir, file, line, question, gh: ghFor(r.owner, r.repo), llm: llmConfigFromEnv() });
      return text(renderAnswer(result));
    } catch (err) {
      return fail(err);
    }
  },
);

server.registerTool(
  "trace_line",
  {
    title: "Trace a line",
    description: "List every commit that changed a line, marking formatting, rename and merge commits as noise.",
    inputSchema: { repo: repoArg, file: z.string(), line: z.number().int().min(1) },
  },
  async ({ repo, file, line }) => {
    try {
      const r = await resolveRepo(repo, cacheDir);
      const t = await traceLine(r.dir, file, line);
      const rows = t.history.map(
        (c) => `- \`${c.sha.slice(0, 7)}\` ${c.date.slice(0, 10)} ${c.authorName}: ${c.subject}${c.noise ? ` _(noise: ${c.noiseReason})_` : ""}`,
      );
      return text([`### History of \`${t.file}:${t.line}\``, "```", t.text, "```", ...rows].join("\n"));
    } catch (err) {
      return fail(err);
    }
  },
);

server.registerTool(
  "files_at_risk",
  {
    title: "Files at risk",
    description: "Rank files by how much of them was written by contributors who have left, with a bus factor per file.",
    inputSchema: {
      repo: repoArg,
      limit: z.number().int().min(1).max(100).optional(),
      departedAfterDays: z.number().int().min(1).optional().describe("Days without a commit before someone counts as departed. Default 180."),
    },
  },
  async ({ repo, limit, departedAfterDays }) => {
    try {
      const r = await resolveRepo(repo, cacheDir);
      const files = hauntedFilesFrom(await collectRepoStats(r.dir), { limit: limit ?? 15, departedAfterDays });
      const rows = files.map(
        (f) =>
          `| \`${f.file}\` | ${(f.departedShare * 100).toFixed(0)}% | ${f.busFactor} | ${f.authors
            .slice(0, 3)
            .map((a) => `${a.name}${a.departed ? " (left)" : ""}`)
            .join(", ")} |`,
      );
      return text(["| File | Written by departed | Bus factor | Main authors |", "| --- | --- | --- | --- |", ...rows].join("\n"));
    } catch (err) {
      return fail(err);
    }
  },
);

server.registerTool(
  "list_contributors",
  {
    title: "List contributors",
    description: "List contributors with their era, commit count and whether they have departed.",
    inputSchema: { repo: repoArg, departedAfterDays: z.number().int().min(1).optional() },
  },
  async ({ repo, departedAfterDays }) => {
    try {
      const r = await resolveRepo(repo, cacheDir);
      const ghosts = ghostsFrom(await collectRepoStats(r.dir), departedAfterDays).slice(0, 25);
      const rows = ghosts.map(
        (g) =>
          `| ${g.name}${g.departed ? " (left)" : ""} | ${g.firstCommit.slice(0, 10)} → ${g.lastCommit.slice(0, 10)} | ${g.commits} | ${g.topFiles
            .slice(0, 2)
            .map((f) => `\`${f.file}\``)
            .join(", ")} |`,
      );
      return text(["| Contributor | Active | Commits | Top files |", "| --- | --- | --- | --- |", ...rows].join("\n"));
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
      "Give a local repository path to check its uncommitted edits, or a GitHub pull request (URL or owner/repo#N) to check that pull request. " +
      "Call this before committing a clean-up, and when reviewing a pull request.",
    inputSchema: {
      repo: repoArg.optional().describe('Local repository path (checks uncommitted edits against HEAD), or "owner/repo" together with `pr`.'),
      pr: z
        .union([z.string(), z.number().int().min(1)])
        .optional()
        .describe('Pull request: a GitHub URL, "owner/repo#N", or a number when `repo` names the GitHub repository.'),
    },
  },
  async ({ repo, pr }) => {
    try {
      const optOut = { extraIgnore: (process.env.OPT_OUT_LIST ?? "").split(",") };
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
        const report = await checkChange({ repoDir: dir, base: range.base, head: range.head, gh: ghFor(owner, name), ...optOut });
        return text(renderChangeMarkdown(report, { title: `Before you merge #${number}` }));
      }
      if (!repo) throw new Error("Give a local repository path, or a pull request.");
      const r = await resolveRepo(repo, cacheDir);
      const report = await checkChange({ repoDir: r.dir, gh: ghFor(r.owner, r.repo), slug: r.owner && r.repo ? { owner: r.owner, repo: r.repo } : null, ...optOut });
      return text(renderChangeMarkdown(report));
    } catch (err) {
      return fail(err);
    }
  },
);

await server.connect(new StdioServerTransport());
