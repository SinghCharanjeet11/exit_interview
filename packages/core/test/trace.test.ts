import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { traceLine } from "../src/trace";
import { TraceError } from "../src/types";

let dir: string;

function git(args: string[], env: Record<string, string> = {}) {
  execFileSync("git", ["-C", dir, ...args], { env: { ...process.env, ...env }, stdio: "pipe" });
}

function commit(file: string, content: string, message: string, author: string, date: string) {
  writeFileSync(path.join(dir, file), content);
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

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "exit-interview-"));
  git(["init", "-q", "-b", "main"]);
  git(["config", "core.autocrlf", "false"]);
  commit("client.js", "function call() {\n  return fetch(url);\n}\n", "Add HTTP client", "Ada", "2019-01-10T10:00:00Z");
  commit(
    "client.js",
    "function call() {\n  return retry(() => fetch(url), 3); // upstream drops 1 in 50\n}\n",
    "Retry upstream calls three times\n\nThe payments gateway drops roughly 1 in 50 requests.\nFixes #42",
    "Ada",
    "2019-03-02T10:00:00Z",
  );
  commit(
    "client.js",
    "function call() {\n    return retry(() => fetch(url), 3); // upstream drops 1 in 50\n}\n",
    "Run prettier",
    "Linus",
    "2021-06-01T10:00:00Z",
  );
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("traceLine (integration, real git)", () => {
  it("Req 1.1/2.2: finds the retry commit and skips the formatting commit", async () => {
    const trace = await traceLine(dir, "client.js", 2);
    expect(trace.history.map((c) => c.subject)).toEqual(["Run prettier", "Retry upstream calls three times", "Add HTTP client"]);
    expect(trace.history[0]!.noise).toBe(true);
    expect(trace.history[0]!.noiseReason).toBe("whitespace-only");
    expect(trace.latest?.subject).toBe("Retry upstream calls three times");
    expect(trace.latest?.body).toContain("Fixes #42");
    expect(trace.origin?.subject).toBe("Add HTTP client");
    expect(trace.text).toContain("retry");
  });

  it("Req 1.2: rejects paths outside the repository", async () => {
    await expect(traceLine(dir, "../etc/passwd", 1)).rejects.toMatchObject({ code: "PATH_OUTSIDE_REPO" });
  });

  it("Req 1.3: rejects out-of-range lines", async () => {
    await expect(traceLine(dir, "client.js", 0)).rejects.toBeInstanceOf(TraceError);
    await expect(traceLine(dir, "client.js", 99)).rejects.toMatchObject({ code: "LINE_OUT_OF_RANGE" });
  });

  it("reports missing files clearly", async () => {
    await expect(traceLine(dir, "nope.js", 1)).rejects.toMatchObject({ code: "FILE_NOT_FOUND" });
  });
});
