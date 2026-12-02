import { describe, expect, it } from "vitest";
import { events, get, post } from "../support/http";

describe("POST /api/check (Before you merge)", () => {
  it("valid: expressjs/cors#35 streams its stages and finds the documented fix for #33", async () => {
    const r = await post("/api/check", { repo: "expressjs/cors", pr: 35 });
    expect(r.status).toBe(200);
    const ev = events(r.text);
    const stages = ev.map((e) => e.stage);
    expect(stages[0]).toBe("clone");
    expect(stages).toContain("trace");
    const done = ev.at(-1) as { stage: string; report: { findings: { documented: boolean; refs: { number: number }[] }[] } };
    expect(done.stage).toBe("done");
    const documented = done.report.findings.filter((f) => f.documented);
    expect(documented.length).toBeGreaterThan(0);
    expect(documented.flatMap((f) => f.refs.map((x) => x.number))).toContain(33);
  });
  it("accepts a pull request URL", async () => {
    const r = await post("/api/check", { repo: "expressjs/cors", pr: "https://github.com/expressjs/cors/pull/39" });
    expect(events(r.text).at(-1)?.stage).toBe("done");
  });
  it("pull request that does not exist → error event", async () => {
    const r = await post("/api/check", { repo: "expressjs/cors", pr: 999999 });
    const last = events(r.text).at(-1)!;
    expect(last.stage).toBe("error");
    expect(String(last.error)).toMatch(/could not be fetched/);
  });
  it.each([
    ["missing pr", { repo: "expressjs/cors" }],
    ["text pr", { repo: "expressjs/cors", pr: "abc" }],
    ["injection attempt", { repo: "expressjs/cors", pr: "35; rm -rf /" }],
    ["zero", { repo: "expressjs/cors", pr: 0 }],
    ["bad repo", { repo: "nope", pr: 35 }],
  ])("invalid (%s) → 400 JSON before any work starts", async (_, body) => {
    const r = await post("/api/check", body);
    expect(r.status).toBe(400);
    expect(typeof r.json.error).toBe("string");
  });
  it("wrong method → 405", async () => {
    expect((await get("/api/check")).status).toBe(405);
  });
});
