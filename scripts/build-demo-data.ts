/**
 * Records real séances from a public repository for the landing page's live demo.
 * Usage: npx tsx scripts/build-demo-data.ts [owner/repo] [file] [line,line,...]
 * Responses are cached in SEANCE_CACHE_DIR, so re-running costs no API calls.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import {
  askGhost,
  collectRepoStats,
  ghostsFrom,
  GitHubClient,
  hauntedFilesFrom,
  llmConfigFromEnv,
  resolveRepo,
} from "../packages/core/src/index";

const slug = process.argv[2] ?? "expressjs/cors";
const file = process.argv[3] ?? "lib/index.js";
const lines = (process.argv[4] ?? "6,12,30,54").split(",").map(Number);
const cacheDir = path.resolve(process.env.SEANCE_CACHE_DIR ?? ".seance-cache");

const repo = await resolveRepo(slug, cacheDir);
const gh = new GitHubClient(repo.owner!, repo.repo!, { token: process.env.GITHUB_TOKEN, cacheDir });
const llm = llmConfigFromEnv();
const source = await readFile(path.join(repo.dir, file), "utf8");

const seances = [];
for (const line of lines) {
  const r = await askGhost({ repoDir: repo.dir, file, line, gh, llm });
  seances.push({
    line,
    ghost: r.ghost ? { name: r.ghost.name, lastSeen: r.ghost.lastSeen } : null,
    mode: r.mode,
    answer: r.answer,
    evidence: r.evidence,
    history: r.trace.history.map((c) => ({
      sha: c.sha,
      author: c.authorName,
      date: c.date,
      subject: c.subject,
      noise: c.noise,
      noiseReason: c.noiseReason,
    })),
  });
  console.log(`line ${line}: ${r.answer.sentences.length} sentences, ${r.evidence.length} evidence, ghost ${r.ghost?.name}`);
}

const stats = await collectRepoStats(repo.dir);
const out = {
  repo: slug,
  file,
  recordedAt: new Date().toISOString(),
  source: source.split(/\r?\n/),
  seances,
  ghosts: ghostsFrom(stats)
    .slice(0, 10)
    .map(({ email: _email, ...g }) => g),
  hauntedFiles: hauntedFilesFrom(stats, { limit: 10 }),
  githubRequests: gh.requests,
};
const target = path.resolve("apps/web/data/demo.json");
await mkdir(path.dirname(target), { recursive: true });
await writeFile(target, JSON.stringify(out, null, 2));
console.log(`wrote ${target} (${gh.requests} GitHub requests)`);
