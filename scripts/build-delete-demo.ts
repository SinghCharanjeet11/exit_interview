// Record what Exit Interview says when each line of a file is deleted, for the landing page's
// "Try to delete it" editor. Uses the engine's own checkChange on a scratch clone: delete one
// line, check the working tree, put the line back. Nothing in the output is hand-written.
// Usage: npx tsx scripts/build-delete-demo.ts <scratch clone of expressjs/cors> [file] [lines]
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { checkChange, GitHubClient, runGit } from "@exit-interview/core";

const [dir, file = "lib/index.js", count = "80"] = process.argv.slice(2);
if (!dir) throw new Error("usage: build-delete-demo <clone dir> [file] [lines]");
const status = (await runGit(dir, ["status", "--porcelain"])).trim();
if (status) throw new Error(`The clone has local changes; use a clean scratch clone.\n${status}`);

const gh = new GitHubClient("expressjs", "cors", { token: process.env.GITHUB_TOKEN, cacheDir: path.resolve("apps/web/.exit-interview-cache") });
const abs = path.join(dir, file);
const original = readFileSync(abs, "utf8");
const lines = original.split(/(?<=\n)/); // keep each line's own ending (LF or CRLF)
const sha = (await runGit(dir, ["rev-parse", "HEAD"])).trim();

type Ref = { number: number; kind: string; title?: string; url: string; closing: boolean };
const out: { n: number; text: string; kind: "trivial" | "documented" | "quiet" | "unknown"; writer?: object; refs?: Ref[] }[] = [];
try {
  for (let i = 0; i < Math.min(Number(count), lines.length); i++) {
    const text = lines[i]!.replace(/\r?\n$/, "");
    writeFileSync(abs, lines.filter((_, j) => j !== i).join(""));
    const r = await checkChange({ repoDir: dir, gh, slug: { owner: "expressjs", repo: "cors" } });
    writeFileSync(abs, original);
    const f = r.findings[0];
    if (!f) {
      out.push({ n: i + 1, text, kind: r.ignoredLines ? "trivial" : "unknown" });
      continue;
    }
    out.push({
      n: i + 1,
      text,
      kind: f.documented ? "documented" : "quiet",
      writer: { author: f.commit.author, date: f.commit.date, subject: f.commit.subject, sha: f.commit.sha, url: f.commit.url },
      refs: f.refs.map(({ number, kind, title, url, closing }) => ({ number, kind, title, url, closing })),
    });
    process.stdout.write(`${i + 1}:${f.documented ? "D" : "q"} `);
  }
} finally {
  writeFileSync(abs, original);
}
const target = path.resolve("apps/web/data/delete-demo.json");
writeFileSync(target, JSON.stringify({ repo: "expressjs/cors", file, sha, recordedAt: new Date().toISOString().slice(0, 10), lines: out }, null, 2) + "\n");
const tally = out.reduce<Record<string, number>>((m, l) => ((m[l.kind] = (m[l.kind] ?? 0) + 1), m), {});
console.log("\nwrote", target, tally);
