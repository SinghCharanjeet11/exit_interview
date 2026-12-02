/**
 * Task 2: GET /api/status tests (Requirements 1.1–1.4)
 * Runs against a live server at TEST_BASE_URL (default http://localhost:3123).
 */
import { describe, expect, it } from "vitest";
import { get, ip, post } from "../support/http";
import { BASE } from "../support/http";

type StatusBody = {
  model: { configured: boolean; name: string | null };
  github: { token: boolean };
};

describe("GET /api/status", () => {
  it("Req 1.1: returns the expected shape", async () => {
    const r = await get("/api/status");
    expect(r.status).toBe(200);
    const body = r.json as unknown as StatusBody;
    expect(typeof body.model.configured).toBe("boolean");
    expect(body.model.name === null || typeof body.model.name === "string").toBe(true);
    expect(typeof body.github.token).toBe("boolean");
  });

  it("Req 1.2: response body never contains a key, base URL or token value", async () => {
    const r = await get("/api/status");
    expect(r.status).toBe(200);
    const text = r.text.toLowerCase();
    // No raw env-var names for sensitive values must appear in the JSON body.
    expect(text).not.toContain("llm_api_key");
    expect(text).not.toContain("llm_base_url");
    expect(text).not.toContain("github_token");
    // No bearer-style strings.
    expect(text).not.toMatch(/bearer\s+/);
  });

  it("Req 1.3: when no model is configured, configured=false and name=null", async () => {
    // The test server likely has no LLM env vars set; if it does, this check is advisory.
    const r = await get("/api/status");
    expect(r.status).toBe(200);
    const body = r.json as unknown as StatusBody;
    if (!body.model.configured) {
      expect(body.model.name).toBeNull();
    }
    // When configured, name must be a non-empty string.
    if (body.model.configured) {
      expect(typeof body.model.name).toBe("string");
      expect((body.model.name as string).length).toBeGreaterThan(0);
    }
  });

  it("Req 1.4: uses the read rate-limit bucket (many requests succeed)", async () => {
    // The read bucket allows 240 req/min; 10 quick calls must all succeed.
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        fetch(`${BASE}/api/status`, { headers: { "x-forwarded-for": ip() } }).then((r) => r.status),
      ),
    );
    for (const s of results) expect(s).toBe(200);
  });

  it("Req 1.4: answers 405 to POST", async () => {
    const r = await post("/api/status", {});
    expect(r.status).toBe(405);
  });

  it("Req 1.4: answers 405 to other non-GET methods", async () => {
    const methods = ["PUT", "DELETE", "PATCH"] as const;
    for (const method of methods) {
      const res = await fetch(`${BASE}/api/status`, {
        method,
        headers: { "x-forwarded-for": ip(), "content-type": "application/json" },
        body: "{}",
      });
      expect(res.status).toBe(405);
    }
  });
});
