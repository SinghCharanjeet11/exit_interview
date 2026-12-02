import { describe, expect, it } from "vitest";
import { UserError } from "@/lib/server/respond";
import { days, filePath, lineNumber, pullNumber, question, repoSlug, revision } from "@/lib/server/validate";

const rejects = (fn: () => unknown) => expect(fn).toThrow(UserError);

describe("repoSlug: only GitHub owner/repo (SSRF guard)", () => {
  it("accepts slugs and GitHub URLs", () => {
    expect(repoSlug("expressjs/cors")).toEqual({ owner: "expressjs", repo: "cors" });
    expect(repoSlug("https://github.com/expressjs/cors.git")).toEqual({ owner: "expressjs", repo: "cors" });
  });
  it.each([
    "",
    null,
    42,
    "https://evil.example/owner/repo",
    "http://169.254.169.254/latest/meta-data",
    "file:///etc/passwd",
    "../../etc/passwd",
    "owner/..",
    "-oProxyCommand=x/repo",
    "owner/repo\nX-Injected: 1",
    "a".repeat(250) + "/b",
  ])("rejects %s", (input) => rejects(() => repoSlug(input)));
});

describe("filePath: stays inside the repository", () => {
  it("accepts ordinary paths", () => expect(filePath("lib/index.js")).toBe("lib/index.js"));
  it.each(["", "/etc/passwd", "../secret", "lib/../../x", "C:/Windows/win.ini", "--output=x", "a\u0000b", "x".repeat(600)])("rejects %j", (p) =>
    rejects(() => filePath(p)),
  );
  it("normalises backslashes before checking", () => rejects(() => filePath(String.raw`lib\..\..\x`)));
});

describe("lineNumber, revision, pullNumber, question, days", () => {
  it("lines are positive integers up to a million", () => {
    expect(lineNumber(12)).toBe(12);
    expect(lineNumber("12")).toBe(12);
    for (const bad of [0, -1, 1.5, "12a", null, 1_000_001, Number.NaN]) rejects(() => lineNumber(bad));
  });
  it("revisions are hex commit ids only", () => {
    expect(revision("FEE800F")).toBe("fee800f");
    expect(revision(undefined)).toBeUndefined();
    for (const bad of ["HEAD", "main", "--all", "abc", "fee800f^", "fee800f~1", "@{-1}", 7]) rejects(() => revision(bad));
  });
  it("pull requests: number, #n, or a pull URL", () => {
    expect(pullNumber(35)).toBe(35);
    expect(pullNumber("#35")).toBe(35);
    expect(pullNumber("https://github.com/expressjs/cors/pull/35/files")).toBe(35);
    for (const bad of [0, "-1", "abc", "35; rm -rf /", "1e3", null]) rejects(() => pullNumber(bad));
  });
  it("questions are capped and stripped of control characters", () => {
    expect(question("why?\u0000")).toBe("why?");
    expect(question("x".repeat(900))!.length).toBe(500);
    expect(question(5)).toBeUndefined();
  });
  it("days are clamped", () => {
    expect(days("30")).toBe(30);
    expect(days("-4")).toBe(180);
    expect(days("999999")).toBe(3650);
  });
});
