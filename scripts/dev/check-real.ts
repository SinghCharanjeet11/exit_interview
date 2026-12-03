// Dev helper: run Before you merge on a cached clone and print the findings with their assessment.
import path from "node:path";
import { checkChange, GitHubClient, renderChangeMarkdown, resolvePullRequest } from "@exit-interview/core";
const [slug = "expressjs/cors", pr = "35"] = process.argv.slice(2);
const [owner, repo] = slug.split("/") as [string, string];
const cacheDir = path.resolve("apps/web/.exit-interview-cache");
const dir = path.join(cacheDir, "repos", owner.toLowerCase(), repo.toLowerCase());
const gh = new GitHubClient(owner, repo, { token: process.env.GITHUB_TOKEN, cacheDir });
const range = await resolvePullRequest(dir, Number(pr));
const r = await checkChange({ repoDir: dir, base: range.base, head: range.head, gh });
for (const f of r.findings) console.log(f.priority, f.evidence, "|", f.signals.map((s) => s.label).join("; "), "|", f.priorityReason, "|", f.evidenceReason);
console.log("\n" + renderChangeMarkdown(r, { title: `Before you merge #${pr}` }));
console.log("github requests:", gh.requests, "rateLimited:", gh.rateLimited);
