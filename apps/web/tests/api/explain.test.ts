import { describe, expect, it } from "vitest";
import { get, hasEmailKey, post } from "../support/http";

type Answer = {
  answer: { silent: boolean; sentences: { text: string; cites: string[] }[] };
  evidence: { id: string; url: string }[];
  history: unknown[];
};

describe("POST /api/explain", () => {
  it("valid: line 12 of lib/index.js, every sentence cites evidence that exists", async () => {
    const r = await post("/api/explain", { repo: "expressjs/cors", file: "lib/index.js", line: 12 });
    expect(r.status).toBe(200);
    const a = r.json as unknown as Answer;
    expect(a.answer.silent).toBe(false);
    const ids = new Set(a.evidence.map((e) => e.id));
    for (const s of a.answer.sentences) {
      expect(s.cites.length).toBeGreaterThan(0);
      for (const c of s.cites) expect(ids.has(c)).toBe(true);
    }
    for (const e of a.evidence) expect(e.url).toMatch(/^https:\/\/github\.com\//);
    expect(hasEmailKey(r.json)).toBe(false);
  });
  it("valid with rev: explains a line as it was at a past commit", async () => {
    const r = await post("/api/explain", { repo: "expressjs/cors", file: "lib/index.js", line: 105, rev: "fee800f0dc13a1df5b696035f09c43b8c714371b" });
    expect(r.status).toBe(200);
  });
  it("question with markup is accepted and never echoed back as HTML", async () => {
    const r = await post("/api/explain", { repo: "expressjs/cors", file: "lib/index.js", line: 12, question: "<img src=x onerror=alert(1)>" });
    expect(r.status).toBe(200);
    expect(r.text).not.toContain("onerror=alert");
  });
  it.each([
    ["line 0", { repo: "expressjs/cors", file: "lib/index.js", line: 0 }, 400],
    ["negative line", { repo: "expressjs/cors", file: "lib/index.js", line: -3 }, 400],
    ["fractional line", { repo: "expressjs/cors", file: "lib/index.js", line: 1.5 }, 400],
    ["line past the end", { repo: "expressjs/cors", file: "lib/index.js", line: 99999 }, 400],
    ["missing file", { repo: "expressjs/cors", line: 12 }, 400],
    ["missing repo", { file: "lib/index.js", line: 12 }, 400],
    ["traversal", { repo: "expressjs/cors", file: "../package.json", line: 1 }, 400],
    ["ref expression as rev", { repo: "expressjs/cors", file: "lib/index.js", line: 12, rev: "HEAD~3" }, 400],
    ["option as rev", { repo: "expressjs/cors", file: "lib/index.js", line: 12, rev: "--all" }, 400],
    ["wrong types", { repo: ["expressjs/cors"], file: { a: 1 }, line: "twelve" }, 400],
  ])("invalid (%s) → %i", async (_, body, status) => {
    expect((await post("/api/explain", body)).status).toBe(status);
  });
  it("malformed JSON → 400", async () => {
    expect((await post("/api/explain", "{not json")).status).toBe(400);
  });
  it("JSON array → 400", async () => {
    expect((await post("/api/explain", "[1,2,3]")).status).toBe(400);
  });
  it("wrong content type → 415", async () => {
    expect((await post("/api/explain", "repo=expressjs/cors", { "content-type": "application/x-www-form-urlencoded" })).status).toBe(415);
  });
  it("oversized body → 413", async () => {
    expect((await post("/api/explain", { repo: "expressjs/cors", file: "lib/index.js", line: 12, question: "x".repeat(20_000) })).status).toBe(413);
  });
  it("wrong method → 405", async () => {
    expect((await get("/api/explain")).status).toBe(405);
  });
});
