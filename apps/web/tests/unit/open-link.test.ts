import { describe, expect, it } from "vitest";
import { appTitle, appUrl } from "@/lib/app-url";
import { planOpen } from "@/lib/open-link";

describe("planOpen (open from GitHub)", () => {
  it("opens repositories, pull requests, compares and file lines", () => {
    expect(planOpen("expressjs/cors")).toEqual({ repo: "expressjs/cors", view: "explain" });
    expect(planOpen("expressjs/cors#35")).toEqual({ repo: "expressjs/cors", view: "change", pr: 35 });
    expect(planOpen("https://github.com/expressjs/cors/pull/35/files")).toEqual({ repo: "expressjs/cors", view: "change", pr: 35 });
    expect(planOpen("github.com/expressjs/cors/compare/master...feature/x")).toEqual({ repo: "expressjs/cors", view: "change", compare: "master...feature/x" });
    expect(planOpen("https://github.com/expressjs/cors/blob/master/lib/index.js#L12-L20")).toEqual({
      repo: "expressjs/cors",
      view: "explain",
      rest: "master/lib/index.js",
      line: 12,
      end: 20,
    });
  });
  it("refuses anything that isn't github.com", () => {
    for (const bad of ["https://gitlab.com/a/b", "http://github.com/a/b", "https://github.com.evil.io/a/b", "javascript:alert(1)", "a/b/c/d", ""]) {
      expect(planOpen(bad)).toBeNull();
    }
  });
});

describe("appUrl / appTitle with ranges and compares", () => {
  it("keeps a range and a comparison in the address", () => {
    expect(appUrl({ repo: "a/b", file: "x.js", line: 3, end: 9 })).toBe("/app?repo=a/b&file=x.js&line=3&end=9");
    expect(appUrl({ repo: "a/b", view: "change", compare: "main...feat/x", pr: 5 })).toBe("/app?repo=a/b&view=change&compare=main...feat/x");
    expect(appTitle({ repo: "a/b", file: "src/x.js", line: 3, end: 9 })).toBe("x.js, lines 3–9 · a/b");
    expect(appTitle({ repo: "a/b", view: "change", compare: "main...dev" })).toBe("Before you merge main...dev · a/b");
  });
});
