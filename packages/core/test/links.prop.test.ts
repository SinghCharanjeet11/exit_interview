import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { parseGitHubUrl, parseIssueRefs, parseRepoSlug } from "../src/links";

const keyword = fc.constantFrom("fixes", "Fixes", "fixed", "closes", "Closed", "resolve", "Resolves", "fix", "close");
const filler = fc.stringMatching(/^[a-z ,.]{0,30}$/);
const num = fc.integer({ min: 1, max: 999_999 });

describe("parseIssueRefs (property-based)", () => {
  it("Req 3.3: a closing keyword before #n is always found and marked closing", () => {
    fc.assert(
      fc.property(filler, keyword, num, filler, (before, kw, n, after) => {
        const refs = parseIssueRefs(`${before} ${kw} #${n} ${after}`);
        const ref = refs.find((r) => r.number === n && !r.owner);
        expect(ref?.closing).toBe(true);
      }),
    );
  });

  it("cross-repo references keep owner and repo", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z][a-z0-9-]{0,10}$/), fc.stringMatching(/^[a-z][a-z0-9._-]{0,10}$/), num, (owner, repo, n) => {
        const [ref] = parseIssueRefs(`closes ${owner}/${repo}#${n}`);
        expect(ref).toEqual({ owner, repo, number: n, closing: true });
      }),
    );
  });

  it("never returns duplicates, and closing wins over a plain mention", () => {
    fc.assert(
      fc.property(num, (n) => {
        const refs = parseIssueRefs(`see #${n}, then fixes #${n}, and #${n} again`);
        expect(refs).toHaveLength(1);
        expect(refs[0]!.closing).toBe(true);
      }),
    );
  });

  it("never throws and only returns positive integers", () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        for (const r of parseIssueRefs(s)) expect(Number.isSafeInteger(r.number) && r.number > 0).toBe(true);
      }),
    );
  });
});

describe("parseIssueRefs (examples)", () => {
  it("ignores HTML entities and anchors in URLs", () => {
    expect(parseIssueRefs("&#39; and https://x.dev/page#12")).toEqual([]);
  });
});

describe("parseRepoSlug", () => {
  it("accepts slugs and URLs", () => {
    expect(parseRepoSlug("expressjs/express")).toEqual({ owner: "expressjs", repo: "express" });
    expect(parseRepoSlug("https://github.com/expressjs/express.git")).toEqual({ owner: "expressjs", repo: "express" });
    expect(parseRepoSlug("https://github.com/expressjs/express/blob/master/index.js")).toEqual({ owner: "expressjs", repo: "express" });
    expect(parseRepoSlug("not a repo")).toBeNull();
  });
});

describe("parseGitHubUrl (github-deep-link spec)", () => {
  it("reads file links with a line or a range", () => {
    expect(parseGitHubUrl("https://github.com/expressjs/cors/blob/master/lib/index.js#L12")).toEqual({
      kind: "file", owner: "expressjs", repo: "cors", rest: "master/lib/index.js", line: 12, endLine: null,
    });
    expect(parseGitHubUrl("https://www.github.com/a/b/blob/feature/x/src/My%20File.ts#L3-L9")).toMatchObject({ rest: "feature/x/src/My File.ts", line: 3, endLine: 9 });
    expect(parseGitHubUrl("https://github.com/a/b/blob/main/README.md")).toMatchObject({ line: null, endLine: null });
  });
  it("reads repositories, pull requests and compare links", () => {
    expect(parseGitHubUrl("https://github.com/a/b")).toEqual({ kind: "repo", owner: "a", repo: "b" });
    expect(parseGitHubUrl("https://github.com/a/b.git")).toEqual({ kind: "repo", owner: "a", repo: "b" });
    expect(parseGitHubUrl("https://github.com/a/b/tree/main/src")).toEqual({ kind: "repo", owner: "a", repo: "b" });
    expect(parseGitHubUrl("https://github.com/a/b/pull/35/files")).toEqual({ kind: "pull", owner: "a", repo: "b", number: 35 });
    expect(parseGitHubUrl("https://github.com/a/b/compare/main...feature/x")).toEqual({ kind: "compare", owner: "a", repo: "b", base: "main", head: "feature/x" });
  });
  it("rejects other hosts, schemes, user-info, ports and traversal", () => {
    for (const bad of [
      "http://github.com/a/b",
      "https://github.com.evil.com/a/b",
      "https://evil.com/github.com/a/b",
      "https://user:pass@github.com/a/b",
      "https://github.com:8443/a/b",
      "javascript:alert(1)//github.com/a/b",
      "https://github.com/a/b/blob/main/%2e%2e/%2e%2e/etc/passwd",
      "https://github.com/a/b/blob/main/x%00y",
      "https://github.com/-bad/b",
      "https://github.com/a",
      "file:///etc/passwd",
      "github.com/a/b",
    ]) expect(parseGitHubUrl(bad)).toBeNull();
  });
  it("property: anything accepted has a valid owner and repository and no traversal", () => {
    fc.assert(
      fc.property(fc.webUrl({ withFragments: true, withQueryParameters: true }), fc.string(), (u, s) => {
        for (const candidate of [u, `https://github.com/${s}`, `https://github.com/a/b/blob/${s}#L${s}`]) {
          const r = parseGitHubUrl(candidate);
          if (!r) continue;
          expect(r.owner).toMatch(/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/);
          expect(r.repo).toMatch(/^[A-Za-z0-9._-]{1,100}$/);
          if (r.kind === "file") {
            expect(r.rest.split("/")).not.toContain("..");
            expect(r.rest).not.toMatch(/[\0-\x1f]/);
          }
        }
      }),
    );
  });
});
