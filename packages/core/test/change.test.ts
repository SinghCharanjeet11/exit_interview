import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { checkChange, lineRanges, parsePullRef, renderChangeMarkdown } from "../src/change";
import { RISK_POLICY } from "../src/risk";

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

/* ---------------- risk findings spec: coverage, renames, shallow history, priority ---------------- */

describe("checkChange: risk findings (real git)", () => {
  let repo: string;
  const run = (args: string[], cwd = repo, env: Record<string, string> = {}) =>
    execFileSync("git", ["-C", cwd, ...args], { env: { ...process.env, ...env }, stdio: "pipe", encoding: "utf8" });
  const who = (name: string, date: string) => ({
    GIT_AUTHOR_NAME: name,
    GIT_AUTHOR_EMAIL: `${name.toLowerCase()}@example.com`,
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_NAME: name,
    GIT_COMMITTER_EMAIL: `${name.toLowerCase()}@example.com`,
    GIT_COMMITTER_DATE: date,
  });
  const write = (file: string, content: string | Buffer) => {
    const full = path.join(repo, file);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  };
  const save = (message: string, name: string, date: string) => {
    run(["add", "-A"]);
    run(["commit", "-q", "-m", message], repo, who(name, date));
  };

  beforeAll(() => {
    repo = mkdtempSync(path.join(tmpdir(), "exit-interview-risk-"));
    run(["init", "-q", "-b", "main"]);
    run(["config", "core.autocrlf", "false"]);
    write("src/guard.js", ["export function guard(origin) {", "  if (origin === 'null') return false;", "  return true;", "}", ""].join("\n"));
    write("src/util.js", ["export const a = 1;", "export const b = 2;", ""].join("\n"));
    write("logo.png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 3, 0, 4]));
    save("Add guard and helpers", "Ada", "2020-01-01T10:00:00Z");
    // A documented fix that came with a test: high priority when removed.
    write("src/guard.js", ["export function guard(origin) {", "  if (origin === 'null') return false;", "  if (!origin) return false;", "  return true;", "}", ""].join("\n"));
    write("test/guard.test.js", ["import { guard } from '../src/guard.js';", "test('rejects a missing origin', () => expect(guard(undefined)).toBe(false));", ""].join("\n"));
    save("Reject requests without an origin\n\nRequests with no Origin header slipped through the allow list.\nFixes #12", "Ada", "2020-02-01T10:00:00Z");
  });
  afterAll(() => rmSync(repo, { recursive: true, force: true }));

  const reset = () => {
    run(["reset", "-q", "--hard"]);
    run(["clean", "-qfd"]);
  };

  it("a removed line fixed with a test is high priority, explains itself and says what to do", async () => {
    write("src/guard.js", ["export function guard(origin) {", "  if (origin === 'null') return false;", "  return true;", "}", ""].join("\n"));
    const r = await checkChange({ repoDir: repo, slug: { owner: "acme", repo: "api" } });
    reset();
    const top = r.findings[0]!;
    expect(top.priority).toBe("high");
    expect(top.evidence).toBe("partial"); // #12 could not be read without GitHub
    expect(top.signals.map((s) => s.type)).toEqual(expect.arrayContaining(["closes-issue", "explained-commit", "test-changed"]));
    expect(top.actions).toContain("Run test/guard.test.js: it was changed together with these lines.");
    expect(r.policy).toBe(RISK_POLICY);
    expect(r.coverage).toMatchObject({ files: 1, historyLimited: false, skipped: { limit: 0, tooLarge: 0, traceFailed: 0 } });
    const md = renderChangeMarkdown(r);
    expect(md).toContain("High priority · Partial evidence.");
    expect(md).toContain("Why it fired: Closes #12");
    expect(md).toContain(`policy ${RISK_POLICY}`);
  });

  it("a pure rename removes nothing; a rename with an edit reports the old path", async () => {
    run(["mv", "src/util.js", "src/helpers.js"]);
    const pure = await checkChange({ repoDir: repo });
    expect(pure.checkedLines).toBe(0);
    expect(pure.findings).toEqual([]);
    write("src/helpers.js", ["export const a = 1;", "export const b = 3;", ""].join("\n"));
    const edited = await checkChange({ repoDir: repo });
    reset();
    expect(edited.findings.flatMap((f) => f.locations.map((l) => l.file))).toEqual(["src/util.js"]);
    expect(edited.findings[0]!.locations[0]!.lines).toEqual([2]);
  });

  it("deleting a whole file checks every line of it; binary files are ignored", async () => {
    rmSync(path.join(repo, "src/util.js"));
    rmSync(path.join(repo, "logo.png"));
    const r = await checkChange({ repoDir: repo });
    reset();
    expect(r.checkedLines).toBe(2);
    expect(r.findings[0]!.locations[0]).toMatchObject({ file: "src/util.js", lines: [1, 2], replaced: false });
    expect(r.findings[0]!.priority).toBe("low");
  });

  it("with no documented line, the report says no warning was found and never calls it safe", async () => {
    write("src/util.js", "export const a = 1;\n");
    const r = await checkChange({ repoDir: repo });
    reset();
    const md = renderChangeMarkdown(r);
    expect(md).toContain("**No historical warning found.**");
    expect(md).toContain("doesn't mean the change is safe");
    expect(md.replace("doesn't mean the change is safe", "")).not.toMatch(/\bsafe\b/i);
  });

  it("a shallow clone is reported as limited history", async () => {
    const shallow = mkdtempSync(path.join(tmpdir(), "exit-interview-shallow-"));
    try {
      execFileSync("git", ["clone", "-q", "--depth", "1", `file://${repo.split(path.sep).join("/")}`, shallow], { stdio: "pipe" });
      writeFileSync(path.join(shallow, "src/util.js"), "export const a = 1;\n");
      const r = await checkChange({ repoDir: shallow });
      expect(r.coverage.historyLimited).toBe(true);
      expect(renderChangeMarkdown(r)).toContain("shallow history");
    } finally {
      rmSync(shallow, { recursive: true, force: true });
    }
  });

  it("removed text is redacted before it is reported", async () => {
    write("src/util.js", ["export const a = 1;", 'export const token = "ghp_abcdefghijklmnopqrstuvwxyz0123456789";', ""].join("\n"));
    save("Add token", "Bob", "2020-03-01T10:00:00Z");
    write("src/util.js", "export const a = 1;\n");
    const r = await checkChange({ repoDir: repo });
    run(["reset", "-q", "--hard", "HEAD~1"]);
    const text = r.findings.flatMap((f) => f.locations.flatMap((l) => l.text)).join("\n");
    expect(text).not.toContain("ghp_abcdefghijklmnopqrstuvwxyz0123456789");
    expect(text).toContain("[redacted]");
  });
});
