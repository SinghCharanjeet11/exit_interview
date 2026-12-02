import { describe, expect, it } from "vitest";
import { get, hasEmailKey, post } from "../support/http";

describe("GET /api/contributors", () => {
  it("valid: contributors and files at risk, no email addresses", async () => {
    const r = await get("/api/contributors?repo=expressjs/cors");
    expect(r.status).toBe(200);
    expect((r.json.ghosts as unknown[]).length).toBeGreaterThan(0);
    expect((r.json.hauntedFiles as unknown[]).length).toBeGreaterThan(0);
    expect(hasEmailKey(r.json)).toBe(false);
    expect(r.text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
  });
  it("boundary days values are clamped, not rejected", async () => {
    for (const d of ["0", "-5", "999999", "abc"]) expect((await get(`/api/contributors?repo=expressjs/cors&days=${d}`)).status).toBe(200);
  });
  it("invalid repo → 400", async () => {
    expect((await get("/api/contributors?repo=not-a-slug")).status).toBe(400);
  });
  it("wrong method → 405", async () => {
    expect((await post("/api/contributors", {})).status).toBe(405);
  });
});

describe("GET /api/pulls", () => {
  it("valid: a list of pull requests with numbers and states", async () => {
    const r = await get("/api/pulls?repo=expressjs/cors");
    expect(r.status).toBe(200);
    const pulls = r.json.pulls as { number: number; state: string }[];
    expect(Array.isArray(pulls)).toBe(true);
    for (const p of pulls) expect(["open", "closed", "merged"]).toContain(p.state);
  });
  it("invalid repo → 400", async () => {
    expect((await get("/api/pulls?repo=" + encodeURIComponent("https://evil.example/a/b"))).status).toBe(400);
  });
});

describe("GET /.well-known/security.txt", () => {
  it("RFC 9116 fields are present and Expires is in the future", async () => {
    const r = await get("/.well-known/security.txt");
    expect(r.status).toBe(200);
    expect(r.text).toMatch(/^Contact: mailto:/m);
    const expires = r.text.match(/^Expires: (.+)$/m)?.[1];
    expect(new Date(expires!).getTime()).toBeGreaterThan(Date.now());
  });
});
