/**
 * Records real answers and file history from a public repository for the landing page.
 * Usage: npx tsx scripts/build-demo-data.ts [owner/repo] [file] [line,line,...]
 * Responses are cached in EXIT_INTERVIEW_CACHE_DIR, so re-running costs no API calls.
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
  runGit,
} from "../packages/core/src/index";

const slug = process.argv[2] ?? "expressjs/cors";
const file = process.argv[3] ?? "lib/index.js";
const lines = (process.argv[4] ?? "6,12,30,54").split(",").map(Number);
const cacheDir = path.resolve(process.env.EXIT_INTERVIEW_CACHE_DIR ?? ".exit-interview-cache");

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

// Eight versions of the file across its whole life, oldest first: the glass layers.
// Always includes the first commit, the latest, and the commit that wrote each demo line.
const US = "\x1f";
const all = (await runGit(repo.dir, ["log", `--format=%H${US}%aI${US}%an${US}%s`, "--", file]))
  .trim()
  .split("\n")
  .map((row) => {
    const [sha = "", date = "", author = "", subject = ""] = row.split(US);
    return { sha, date, author, subject };
  })
  .reverse();
const must = new Set<string>([all[0]!.sha, all.at(-1)!.sha]);
for (const s of seances) {
  const writer = s.history.find((h) => !h.noise);
  if (writer) must.add(writer.sha);
}
const picked = new Set(must);
for (let i = 1; picked.size < 8 && i < all.length; i++) {
  const idx = Math.round((i * (all.length - 1)) / 8);
  picked.add(all[idx]!.sha);
}
const versions = [];
for (const c of all.filter((c) => picked.has(c.sha))) {
  const text = await runGit(repo.dir, ["show", `${c.sha}:${file}`]).catch(() => "");
  versions.push({ ...c, lines: text.split(/\r?\n/).slice(0, 40) });
}

const stats = await collectRepoStats(repo.dir);
const out = {
  repo: slug,
  file,
  recordedAt: new Date().toISOString(),
  source: source.split(/\r?\n/),
  answers: seances,
  versions,
  ghosts: ghostsFrom(stats)
    .slice(0, 10)
    .map(({ email: _email, ...g }) => g),
  hauntedFiles: hauntedFilesFrom(stats, { limit: 12 }).map((f) => ({
    ...f,
    lines: [...(stats.files.get(f.file)?.values() ?? [])].reduce((s, n) => s + n, 0),
  })),
  githubRequests: gh.requests,
};
const target = path.resolve("apps/web/data/demo.json");
await mkdir(path.dirname(target), { recursive: true });
await writeFile(target, JSON.stringify(out, null, 2));
console.log(`wrote ${target} (${gh.requests} GitHub requests)`);
