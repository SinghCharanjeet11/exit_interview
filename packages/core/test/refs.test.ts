import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { checkChange } from "../src/change";
import { isSafeRef, parseCompareSpec, resolveBlob, resolveCompare } from "../src/refs";

let root: string;
let upstream: string;
let clone: string;
const git = (cwd: string, args: string[]) =>
  execFileSync("git", ["-C", cwd, ...args], {
    stdio: "pipe",
    encoding: "utf8",
    env: { ...process.env, GIT_AUTHOR_NAME: "Ada", GIT_AUTHOR_EMAIL: "ada@example.com", GIT_COMMITTER_NAME: "Ada", GIT_COMMITTER_EMAIL: "ada@example.com" },
  });
const write = (dir: string, file: string, text: string) => {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(path.join(dir, file), text);
};

beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), "exit-interview-refs-"));
  upstream = path.join(root, "upstream");
  clone = path.join(root, "clone");
  mkdirSync(upstream);
  git(upstream, ["init", "-q", "-b", "main"]);
  git(upstream, ["config", "core.autocrlf", "false"]);
  write(upstream, "src/a.js", "const retries = 3; // gateway drops 1 in 50\nexport default retries;\n");
  git(upstream, ["add", "-A"]);
  git(upstream, ["commit", "-q", "-m", "Retry three times\n\nThe payments gateway drops 1 in 50 requests. Fixes #7"]);
  git(upstream, ["checkout", "-q", "-b", "feature/tidy"]);
  write(upstream, "src/a.js", "export default 1;\n");
  git(upstream, ["commit", "-q", "-am", "Tidy"]);
  git(upstream, ["checkout", "-q", "main"]);
  execFileSync("git", ["clone", "-q", "--single-branch", `file://${upstream.split(path.sep).join("/")}`, clone], { stdio: "pipe" });
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("isSafeRef / parseCompareSpec", () => {
  it("accepts branch, tag and commit names, refuses options and ranges", () => {
    for (const ok of ["main", "feature/tidy", "v1.2.3", "a1b2c3d", "release-2024"]) expect(isSafeRef(ok)).toBe(true);
    for (const bad of ["-p", "--upload-pack=x", "a..b", "a b", "a//b", "x.lock", "", "HEAD@{1}", "a;b", "/abs"]) expect(isSafeRef(bad)).toBe(false);
  });
  it("splits a...b and a..b", () => {
    expect(parseCompareSpec("main...feature/tidy")).toEqual({ base: "main", head: "feature/tidy" });
    expect(parseCompareSpec("v1..v2")).toEqual({ base: "v1", head: "v2" });
    expect(parseCompareSpec("main")).toBeNull();
  });
});

describe("resolveBlob (github-deep-link Req 3)", () => {
  it("splits {ref}/{path} against the clone, and says when the link points at another revision", async () => {
    expect(await resolveBlob(clone, "main/src/a.js")).toEqual({ file: "src/a.js", ref: "main", refFound: true, atHead: true, existsAtHead: true });
    const other = await resolveBlob(clone, "feature/tidy/src/a.js");
    expect(other).toMatchObject({ file: "src/a.js", ref: "feature/tidy", refFound: false, atHead: false, existsAtHead: true });
  });
  it("reports a file the default branch doesn't have", async () => {
    expect((await resolveBlob(clone, "main/src/missing.js")).existsAtHead).toBe(false);
  });
});

describe("resolveCompare (range-and-compare Req 2)", () => {
  it("fetches a branch the single-branch clone doesn't have, and compares from the merge base", async () => {
    const r = await resolveCompare(clone, "main", "feature/tidy");
    expect(r.base).toBe(git(clone, ["rev-parse", "main"]).trim());
    const report = await checkChange({ repoDir: clone, base: r.base, head: r.head });
    expect(report.findings[0]).toMatchObject({ priority: "high", documented: true });
  });
  it("says which ref could not be fetched, and refuses forks and options", async () => {
    await expect(resolveCompare(clone, "main", "no-such-branch")).rejects.toThrow(/"no-such-branch" could not be fetched/);
    await expect(resolveCompare(clone, "main", "someone:feature")).rejects.toThrow(/another fork/);
    await expect(resolveCompare(clone, "--upload-pack=x", "main")).rejects.toThrow(/isn't a branch/);
  });
});
