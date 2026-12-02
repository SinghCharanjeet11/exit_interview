import { describe, expect, it } from "vitest";
import { BASE, get } from "../support/http";

describe("security headers", () => {
  it.each(["/", "/app", "/privacy", "/api/pulls?repo=expressjs/cors"])("%s sends CSP, frame and sniffing protection", async (path) => {
    const r = await get(path);
    const h = r.res.headers;
    expect(h.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(h.get("content-security-policy")).toContain("object-src 'none'");
    expect(h.get("x-frame-options")).toBe("DENY");
    expect(h.get("x-content-type-options")).toBe("nosniff");
    expect(h.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(h.get("x-powered-by")).toBeNull();
  });
  it("API responses are never cached by shared caches", async () => {
    expect((await get("/api/pulls?repo=expressjs/cors")).res.headers.get("cache-control")).toContain("no-store");
  });
  it("no CORS grant to other origins", async () => {
    const r = await get("/api/pulls?repo=expressjs/cors", { origin: "https://evil.example" });
    expect(r.res.headers.get("access-control-allow-origin")).toBeNull();
  });
  it("unknown routes answer 404, not a stack trace", async () => {
    const r = await get("/api/does-not-exist");
    expect(r.status).toBe(404);
    expect(r.text).not.toMatch(/at .*node_modules/);
  });
});

describe("rate limiting", () => {
  it("the ninth check from one address within a minute gets 429 with Retry-After", async () => {
    const statuses: number[] = [];
    let retry: string | null = null;
    for (let i = 0; i < 9; i++) {
      const res = await fetch(BASE + "/api/check", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "192.0.2.77" },
        body: JSON.stringify({ repo: "nope", pr: 1 }), // invalid on purpose: no git work, still counted
      });
      statuses.push(res.status);
      if (res.status === 429) retry = res.headers.get("retry-after");
    }
    expect(statuses.slice(0, 8).every((s) => s === 400)).toBe(true);
    expect(statuses[8]).toBe(429);
    expect(Number(retry)).toBeGreaterThan(0);
  });
});
