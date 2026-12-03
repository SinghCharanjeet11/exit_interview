#!/usr/bin/env tsx
/**
 * scripts/handover.ts — a cited handover note for one contributor (handover spec, Req 3).
 *
 * Usage: npm run handover -- <owner/repo | local-path> "<name>" [--days 180] [--out note.md]
 *
 * Built from history only, without a language model. Prints Markdown, or writes it to --out.
 * Exits 2 on bad arguments and 1 when the person isn't found or opted out.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { buildHandover, collectRepoStats, GitHubClient, HandoverError, resolveRepo } from "@exit-interview/core";

const USAGE = 'Usage: npm run handover -- <owner/repo | local-path> "<contributor name>" [--days 180] [--out note.md]\n';
const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const out = flag("--out");
const daysRaw = flag("--days");
const days = daysRaw ? Number(daysRaw) : 180;
const [repoArg, ...nameParts] = args;
const person = nameParts.join(" ").trim();
if (!repoArg || !person || !Number.isInteger(days) || days < 1) {
  process.stderr.write(USAGE);
  process.exit(2);
}

const cacheDir = path.resolve(process.env.EXIT_INTERVIEW_CACHE_DIR ?? path.join(process.cwd(), ".exit-interview-cache"));
const r = await resolveRepo(repoArg, cacheDir);
const gh = r.owner && r.repo ? new GitHubClient(r.owner, r.repo, { token: process.env.GITHUB_TOKEN, cacheDir }) : null;
try {
  const note = await buildHandover({
    repoDir: r.dir,
    stats: await collectRepoStats(r.dir),
    person,
    gh,
    slug: r.owner && r.repo ? { owner: r.owner, repo: r.repo } : null,
    ignore: new Set((process.env.OPT_OUT_LIST ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)),
    departedAfterDays: days,
  });
  if (out) {
    writeFileSync(out, note.markdown + "\n");
    process.stdout.write(`Wrote ${out}\n`);
  } else process.stdout.write(note.markdown + "\n");
} catch (err) {
  if (err instanceof HandoverError) {
    process.stderr.write(`${err.message}\n`);
    process.exit(1);
  }
  throw err;
}
