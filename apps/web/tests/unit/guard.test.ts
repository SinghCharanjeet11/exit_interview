import { beforeEach, describe, expect, it } from "vitest";
import { clientKey, heavy, jsonBody, rateLimit, resetGuards } from "@/lib/server/guard";
import { errorResponse, UserError } from "@/lib/server/respond";

const req = (headers: Record<string, string> = {}, body?: string) =>
  new Request("http://localhost/api/x", { method: body === undefined ? "GET" : "POST", headers, body });

beforeEach(() => resetGuards());

describe("rateLimit", () => {
  it("allows the bucket size, then answers 429 with Retry-After", () => {
    const r = req({ "x-forwarded-for": "203.0.113.5" });
    for (let i = 0; i < 8; i++) rateLimit(r, "check", 1_000);
    try {
      rateLimit(r, "check", 1_000);
      throw new Error("expected a 429");
    } catch (e) {
      expect(e).toBeInstanceOf(UserError);
      expect((e as UserError).status).toBe(429);
      expect(Number((e as UserError).headers["Retry-After"])).toBeGreaterThan(0);
    }
  });
  it("counts clients separately and forgets after the window", () => {
    const a = req({ "x-forwarded-for": "203.0.113.5" });
    const b = req({ "x-forwarded-for": "203.0.113.6" });
    for (let i = 0; i < 8; i++) rateLimit(a, "check", 0);
    expect(() => rateLimit(b, "check", 0)).not.toThrow();
    expect(() => rateLimit(a, "check", 61_000)).not.toThrow();
  });
  it("uses the hop our own load balancer added, not one the client wrote", () => {
    expect(clientKey(req({ "x-forwarded-for": "198.51.100.1" }))).toBe("198.51.100.1");
    expect(clientKey(req({ "x-forwarded-for": "1.2.3.4, 198.51.100.1" }))).toBe("198.51.100.1");
    expect(clientKey(req())).toBe("direct");
  });
  it("a client can't escape its limit by inventing forwarded addresses", () => {
    for (let i = 0; i < 8; i++) rateLimit(req({ "x-forwarded-for": `10.9.9.${i}, 203.0.113.9` }), "check", 1_000);
    expect(() => rateLimit(req({ "x-forwarded-for": "10.9.9.99, 203.0.113.9" }), "check", 1_000)).toThrow();
  });
  it("counts back TRUSTED_PROXIES hops when there is more than one proxy", () => {
    process.env.TRUSTED_PROXIES = "2";
    try {
      expect(clientKey(req({ "x-forwarded-for": "6.6.6.6, 198.51.100.1, 10.0.0.1" }))).toBe("198.51.100.1");
    } finally {
      delete process.env.TRUSTED_PROXIES;
    }
  });
});

describe("heavy", () => {
  it("never runs more than the limit at once", async () => {
    let now = 0;
    let peak = 0;
    const job = () =>
      heavy(async () => {
        now++;
        peak = Math.max(peak, now);
        await new Promise((r) => setTimeout(r, 5));
        now--;
      });
    await Promise.all(Array.from({ length: 12 }, job));
    expect(peak).toBeLessThanOrEqual(4);
  });
});

describe("jsonBody", () => {
  it("parses a small JSON object", async () => {
    expect(await jsonBody(req({ "content-type": "application/json" }, '{"a":1}'))).toEqual({ a: 1 });
  });
  it.each([
    [{ "content-type": "text/plain" }, '{"a":1}', 415],
    [{ "content-type": "application/json" }, "{not json", 400],
    [{ "content-type": "application/json" }, "[1,2]", 400],
    [{ "content-type": "application/json" }, "null", 400],
    [{ "content-type": "application/json" }, JSON.stringify({ x: "y".repeat(9000) }), 413],
  ])("refuses %j %s with %i", async (headers, body, status) => {
    await expect(jsonBody(req(headers, body))).rejects.toMatchObject({ status });
  });
});

describe("errorResponse", () => {
  it("hides unexpected errors behind a generic message", async () => {
    const origError = console.error;
    console.error = () => undefined;
    const res = errorResponse(new Error("ENOENT: /srv/secret/path"));
    console.error = origError;
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("/srv/secret");
  });
});
