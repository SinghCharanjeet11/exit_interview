import { describe, expect, it } from "vitest";
import { events, get, hasEmailKey, post } from "../support/http";

describe("GET /api/resolve (open from GitHub)", () => {
  it("splits a blob link against the clone", async () => {
    const r = await get("/api/resolve?repo=expressjs/cors&rest=master/lib/index.js");
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ file: "lib/index.js", refFound: true, existsAtHead: true });
  });
  it.each(["master", "master/../../etc/passwd", "-x/y"])("rejects %j", async (rest) => {
    expect((await get(`/api/resolve?repo=expressjs/cors&rest=${encodeURIComponent(rest)}`)).status).toBe(400);
  });
});

describe("POST /api/explain with a range", () => {
  it("explains several lines and returns an assessment", async () => {
    const r = await post("/api/explain", { repo: "expressjs/cors", file: "lib/index.js", line: 20, endLine: 24 });
    expect(r.status).toBe(200);
    expect(r.json.endLine).toBe(24);
    expect(["strong", "partial", "weak", "unavailable"]).toContain((r.json.assessment as { quality: string }).quality);
  });
  it("refuses a range over 80 lines", async () => {
    expect((await post("/api/explain", { repo: "expressjs/cors", file: "lib/index.js", line: 1, endLine: 200 })).status).toBe(400);
  });
});

describe("POST /api/check with a compare range", () => {
  it("refuses forks and option-shaped refs before any work", async () => {
    for (const compare of ["main...someone:x", "--upload-pack=x...main", "nothing"]) {
      expect((await post("/api/check", { repo: "expressjs/cors", compare })).status).toBe(400);
    }
  });
  it("a ref that doesn't exist ends in an error event", async () => {
    const r = await post("/api/check", { repo: "expressjs/cors", compare: "master...no-such-branch-xyz" });
    const last = events(r.text).at(-1)!;
    expect(last.stage).toBe("error");
    expect(String(last.error)).toMatch(/could not be fetched/);
  });
});

describe("GET /api/handover", () => {
  it("builds a cited note without emails", async () => {
    const people = await get("/api/contributors?repo=expressjs/cors");
    const name = (people.json.ghosts as { name: string }[])[0]!.name;
    const r = await get(`/api/handover?repo=expressjs/cors&person=${encodeURIComponent(name)}`);
    expect(r.status).toBe(200);
    expect(String(r.json.markdown)).toContain(`# Handover note:`);
    expect(hasEmailKey(r.json)).toBe(false);
  });
  it("unknown person → 404", async () => {
    expect((await get("/api/handover?repo=expressjs/cors&person=Nobody%20At%20All")).status).toBe(404);
  });
});

describe("POST /api/feedback", () => {
  const ok = { repo: "expressjs/cors", target: "#35", commit: "a".repeat(40), policy: "2026-12-03", verdict: "useful" };
  it("stores a valid entry", async () => {
    const r = await post("/api/feedback", ok);
    expect(r.status).toBe(200);
  });
  it.each([
    ["bad verdict", { ...ok, verdict: "amazing" }],
    ["bad commit", { ...ok, commit: "abc" }],
    ["bad target", { ...ok, target: "<b>" }],
    ["bad repo", { ...ok, repo: "https://evil.example/a/b" }],
  ])("rejects %s", async (_, body) => {
    expect((await post("/api/feedback", body)).status).toBe(400);
  });
  it("refuses a body over 2 KB", async () => {
    expect((await post("/api/feedback", { ...ok, reason: "x".repeat(3000) })).status).toBe(413);
  });
});

describe("POST /api/followup (follow-up spec)", () => {
  const at = { repo: "expressjs/cors", file: "lib/index.js", line: 12 };
  it("a suggested follow-up answers from history, citing only the sources it returns", async () => {
    const r = await post("/api/followup", { ...at, intent: "earlier" });
    expect(r.status).toBe(200);
    const ids = new Set((r.json.evidence as { id: string }[]).map((e) => e.id));
    const sentences = (r.json.answer as { sentences: { cites: string[] }[] }).sentences;
    for (const s of sentences) for (const c of s.cites) expect(ids.has(c)).toBe(true);
    expect(sentences.length > 0 || typeof r.json.note === "string").toBe(true);
    expect(hasEmailKey(r.json)).toBe(false);
  });
  it("a free question without a model quotes related passages or says history doesn't answer it", async () => {
    const r = await post("/api/followup", { ...at, intent: "question", question: "Why 204 and not 200?" });
    expect(r.status).toBe(200);
    expect(r.json.mode).toBe("extractive");
    expect(r.json.related === true || typeof r.json.note === "string").toBe(true);
  });
  it.each([
    [{ intent: "delete" }],
    [{ intent: "question" }],
    [{ intent: "question", question: "   " }],
    [{ intent: "before", earlier: ["a", "b", "c", "d", "e"] }],
    [{ intent: "before", earlier: "a" }],
    [{ intent: "before", line: 0 }],
    [{ intent: "before", file: "../etc/passwd" }],
  ])("refuses %j before any work", async (extra) => {
    expect((await post("/api/followup", { ...at, ...extra })).status).toBe(400);
  });
});
