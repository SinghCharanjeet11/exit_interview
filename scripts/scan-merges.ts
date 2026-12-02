// Scan a cached clone's merged pull requests and print the ones whose change check finds documented reasons.
// Usage: npx tsx scripts/scan-merges.ts <clone dir> <owner> <repo> [limit]
import { checkChange, GitHubClient, runGit } from "@exit-interview/core";
import path from "node:path";

const [dir, owner, repo, limit = "40"] = process.argv.slice(2);
if (!dir || !owner || !repo) throw new Error("usage: scan-merges <dir> <owner> <repo> [limit]");
const gh = new GitHubClient(owner, repo, { token: process.env.GITHUB_TOKEN, cacheDir: path.resolve("apps/web/.exit-interview-cache") });
const merges = (await runGit(dir, ["log", "--merges", "--format=%H %P|%s", `-n${limit}`])).trim().split("\n");
for (const m of merges) {
  const [shas = "", subject = ""] = m.split("|");
  const [, p1, p2] = shas.split(" ");
  if (!p1 || !p2) continue;
  const base = (await runGit(dir, ["merge-base", p1, p2])).trim();
  const r = await checkChange({ repoDir: dir, base, head: p2, gh });
  const doc = r.findings.filter((f) => f.documented);
  if (doc.length) {
    console.log(`\n## ${subject} (checked ${r.checkedLines}, quiet ${r.quiet})`);
    for (const f of doc) console.log(" -", f.headline);
  }
}
