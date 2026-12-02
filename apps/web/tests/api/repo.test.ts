import { describe, expect, it } from "vitest";
import { events, get, post } from "../support/http";

describe("GET /api/repo", () => {
  it("valid: opens expressjs/cors and lists lib/index.js", async () => {
    const r = await get("/api/repo?repo=expressjs/cors");
    expect(r.status).toBe(200);
    expect(r.json.owner).toBe("expressjs");
    expect(r.json.files as string[]).toContain("lib/index.js");
    expect((r.json.head as { sha: string }).sha).toMatch(/^[0-9a-f]{40}$/);
  });
  it("valid, streamed: real stages end with done", async () => {
    const r = await get("/api/repo?repo=expressjs/cors&stream=1");
    expect(r.status).toBe(200);
    expect(r.res.headers.get("content-type")).toContain("application/x-ndjson");
    const ev = events(r.text);
    expect(ev.map((e) => e.stage)).toEqual(["check", "check", "clone", "clone", "files", "done"]);
  });
  it("accepts a GitHub URL", async () => {
    expect((await get("/api/repo?repo=" + encodeURIComponent("https://github.com/expressjs/cors"))).status).toBe(200);
  });
  it.each([
    ["missing", "/api/repo"],
    ["empty", "/api/repo?repo="],
    ["not a slug", "/api/repo?repo=hello"],
    ["other host (SSRF)", "/api/repo?repo=" + encodeURIComponent("https://evil.example/a/b")],
    ["metadata IP (SSRF)", "/api/repo?repo=" + encodeURIComponent("http://169.254.169.254/latest")],
    ["dot-dot", "/api/repo?repo=owner/.."],
    ["option-like", "/api/repo?repo=" + encodeURIComponent("--upload-pack=x/y")],
  ])("invalid (%s) → 400", async (_, path) => {
    const r = await get(path);
    expect(r.status).toBe(400);
    expect(typeof r.json.error).toBe("string");
  });
  it("invalid, streamed → error event, no stack trace", async () => {
    const r = await get("/api/repo?stream=1&repo=hello");
    const ev = events(r.text);
    expect(ev.at(-1)?.stage).toBe("error");
    expect(r.text).not.toMatch(/at .*\.(ts|js):\d+/);
  });
  it("repository that does not exist → 404 with a helpful message", async () => {
    const r = await get("/api/repo?repo=this-owner-does-not-exist-zz/nope-zz");
    expect(r.status).toBe(404);
    expect(String(r.json.error)).toMatch(/exists and is public/);
  });
  it("wrong method → 405", async () => {
    expect((await post("/api/repo", {})).status).toBe(405);
  });
});
