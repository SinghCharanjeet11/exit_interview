import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { collectRepoStats, hauntedFilesFrom } from "../src/ghosts";
import { buildHandover, HandoverError } from "../src/handover";

let dir: string;
function save(files: Record<string, string>, message: string, who: string, date: string) {
  for (const [f, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    writeFileSync(path.join(dir, f), text);
  }
  const email = `${who.toLowerCase()}@example.com`;
  execFileSync("git", ["-C", dir, "add", "-A"], { stdio: "pipe" });
  execFileSync("git", ["-C", dir, "commit", "-q", "-m", message], {
    stdio: "pipe",
    env: { ...process.env, GIT_AUTHOR_NAME: who, GIT_AUTHOR_EMAIL: email, GIT_AUTHOR_DATE: date, GIT_COMMITTER_NAME: who, GIT_COMMITTER_EMAIL: email, GIT_COMMITTER_DATE: date },
  });
}
const lines = (n: number, tag: string) => Array.from({ length: n }, (_, i) => `const ${tag}${i} = ${i};`).join("\n") + "\n";

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "exit-interview-handover-"));
  execFileSync("git", ["-C", dir, "init", "-q", "-b", "main"], { stdio: "pipe" });
  save({ "src/pay.js": lines(30, "p") }, "Add payments\n\nThe gateway needs idempotency keys, so every charge carries one. Fixes #7", "Ada", "2019-01-01T10:00:00Z");
  save({ "src/ledger.js": lines(20, "l") }, "Add ledger", "Ada", "2019-02-01T10:00:00Z");
  save({ "src/pay.js": lines(30, "p") + lines(8, "q") }, "Add refunds", "Bob", "2026-10-01T10:00:00Z");
  save({ "README.md": "# demo\n" }, "Readme", "Cy", "2026-11-01T10:00:00Z");
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("buildHandover (handover spec, Req 3)", () => {
  it("lists held files, their documented changes with links, gaps, candidates and unknowns", async () => {
    const stats = await collectRepoStats(dir);
    expect(stats.commits).toBe(4);
    expect(stats.firstDate).toBe("2019-01-01T10:00:00Z");
    const note = await buildHandover({ repoDir: dir, stats, person: "ada", slug: { owner: "acme", repo: "shop" } });
    expect(note.person).toMatchObject({ name: "Ada", inactive: true, commits: 2 });
    expect(note.files.map((f) => f.file)).toEqual(["src/pay.js", "src/ledger.js"]);
    expect(note.files[0]!.changes[0]!.refs[0]).toMatchObject({ number: 7, closing: true, url: "https://github.com/acme/shop/issues/7" });
    expect(note.gaps).toEqual(["src/ledger.js"]);
    expect(note.candidates).toEqual([{ name: "Bob", share: 8 / 58 }]);
    expect(note.markdown).toContain("# Handover note: Ada");
    expect(note.markdown).toContain("Inactive: no commit in the 180 days before the latest commit in the repository.");
    expect(note.markdown).toMatch(/\[[0-9a-f]{7}\]\(https:\/\/github\.com\/acme\/shop\/commit\/[0-9a-f]{40}\) Jan 2019: "Add payments", fixes \[#7\]/);
    expect(note.markdown).toContain("A candidate based on commits, not a confirmed expert.");
    expect(note.markdown).toContain("not whether they left the project or the company");
    expect(note.markdown).not.toMatch(/\bhas left\b|\bdeparted\b/);
  });

  it("refuses unknown people and people who opted out, and never names opted-out candidates", async () => {
    const stats = await collectRepoStats(dir);
    await expect(buildHandover({ repoDir: dir, stats, person: "Nobody" })).rejects.toBeInstanceOf(HandoverError);
    await expect(buildHandover({ repoDir: dir, stats, person: "Ada", ignore: new Set(["ada@example.com"]) })).rejects.toThrow(/asked not to be included/);
    const note = await buildHandover({ repoDir: dir, stats, person: "Ada", ignore: new Set(["bob"]) });
    expect(note.candidates).toEqual([]);
    expect(note.markdown).not.toContain("Bob");
  });

  it("names an active candidate reviewer for each file at risk", async () => {
    const stats = await collectRepoStats(dir);
    const pay = hauntedFilesFrom(stats, { minLines: 1 }).find((f) => f.file === "src/pay.js")!;
    expect(pay.candidate).toEqual({ name: "Bob", share: 8 / 38 });
    const ledger = hauntedFilesFrom(stats, { minLines: 1 }).find((f) => f.file === "src/ledger.js")!;
    expect(ledger.candidate).toBeNull();
  });
});
