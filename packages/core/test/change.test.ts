import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { checkChange, lineRanges, parsePullRef } from "../src/change";

let dir: string;

function git(args: string[], env: Record<string, string> = {}) {
  return execFileSync("git", ["-C", dir, ...args], { env: { ...process.env, ...env }, stdio: "pipe", encoding: "utf8" });
}

function commit(content: string, message: string, author: string, date: string) {
  writeFileSync(path.join(dir, "client.js"), content);
  git(["add", "-A"]);
  git(["commit", "-q", "-m", message], {
    GIT_AUTHOR_NAME: author,
    GIT_AUTHOR_EMAIL: `${author.toLowerCase()}@example.com`,
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_NAME: author,
    GIT_COMMITTER_EMAIL: `${author.toLowerCase()}@example.com`,
    GIT_COMMITTER_DATE: date,
  });
}

const V1 = ["function call(url) {", "  const res = fetch(url);", "  return res;", "}", ""].join("\n");
const V2 = ["function call(url) {", "  const res = retry(() => fetch(url), 3);", "  return res;", "}", ""].join("\n");
const V3 = ["function call(url) {", "  const res = retry(() => fetch(url), 3);", "  return res; // tidy", "}", ""].join("\n");

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "exit-interview-change-"));
  git(["init", "-q", "-b", "main"]);
  git(["config", "core.autocrlf", "false"]);
  commit(V1, "Add HTTP client", "Ada", "2019-01-10T10:00:00Z");
  commit(V2, "Retry upstream calls three times\n\nThe payments gateway drops roughly 1 in 50 requests.\nFixes #7", "Ada", "2019-03-02T10:00:00Z");
  commit(V3, "tidy", "Linus", "2021-06-01T10:00:00Z");
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("checkChange (integration, real git)", () => {
  it("Req 2.3: removing the retry line raises a documented warning that cites #7", async () => {
    writeFileSync(path.join(dir, "client.js"), ["function call(url) {", "  const res = fetch(url);", "}", ""].join("\n"));
    const report = await checkChange({ repoDir: dir, slug: { owner: "acme", repo: "api" } });
    expect(report.head).toBe("WORKTREE");
    expect(report.checkedLines).toBe(2);
    const top = report.findings[0]!;
    expect(top.documented).toBe(true);
    expect(top.commit.author).toBe("Ada");
    expect(top.refs.map((r) => r.number)).toEqual([7]);
    expect(top.refs[0]!.closing).toBe(true);
    expect(top.locations[0]).toMatchObject({ file: "client.js", lines: [2], replaced: true });
    expect(top.headline).toBe('Rewrites line 2 of client.js. Ada wrote it in Mar 2019: "Retry upstream calls three times" (fixes #7).');
    // the "tidy" line has no documented reason
    expect(report.findings.filter((f) => !f.documented)).toHaveLength(1);
    expect(report.quiet).toBe(1);
  });

  it("Req 3.4: authors in .exitinterview-ignore are not named", async () => {
    const report = await checkChange({ repoDir: dir, extraIgnore: ["ada@example.com"] });
    expect(report.findings[0]!.commit.author).toBe("a contributor who opted out");
    expect(report.findings[0]!.headline).not.toContain("Ada");
  });

  it("compares two commits when a head is given", async () => {
    git(["checkout", "-q", "--", "client.js"]);
    const report = await checkChange({ repoDir: dir, base: "HEAD~2", head: "HEAD~1" });
    // V1 → V2 rewrote line 2, which "Add HTTP client" wrote without a documented reason
    expect(report.findings).toHaveLength(1);
    expect(report.findings[0]!.documented).toBe(false);
  });
});

describe("helpers", () => {
  it("formats line ranges", () => {
    expect(lineRanges([12])).toBe("12");
    expect(lineRanges([13, 12])).toBe("12–13");
    expect(lineRanges([4, 9, 10, 11])).toBe("4, 9–11");
  });
  it("parses pull request references", () => {
    expect(parsePullRef("https://github.com/expressjs/cors/pull/58/files")).toEqual({ owner: "expressjs", repo: "cors", number: 58 });
    expect(parsePullRef("expressjs/cors#58")).toEqual({ owner: "expressjs", repo: "cors", number: 58 });
    expect(parsePullRef("expressjs/cors")).toBeNull();
  });
});
