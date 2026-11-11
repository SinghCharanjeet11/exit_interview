import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { parseIssueRefs, parseRepoSlug } from "../src/links";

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
