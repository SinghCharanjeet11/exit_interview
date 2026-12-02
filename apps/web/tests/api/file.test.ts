import { describe, expect, it } from "vitest";
import { get, post } from "../support/http";

const q = (path: string) => `/api/file?repo=expressjs/cors&path=${encodeURIComponent(path)}`;

describe("GET /api/file", () => {
  it("valid: returns the lines of lib/index.js", async () => {
    const r = await get(q("lib/index.js"));
    expect(r.status).toBe(200);
    expect((r.json.lines as string[])[11]).toContain("optionsSuccessStatus");
  });
  it.each([
    ["missing path", "/api/file?repo=expressjs/cors"],
    ["traversal", q("../../../../etc/passwd")],
    ["nested traversal", q("lib/../../x")],
    ["absolute", q("/etc/passwd")],
    ["windows drive", q("C:/Windows/win.ini")],
    ["option-like", q("--output=/tmp/x")],
    ["NUL byte", q("lib/index.js\u0000")],
    ["too long", q("a/".repeat(300))],
    ["missing repo", "/api/file?path=lib/index.js"],
  ])("invalid (%s) → 400", async (_, path) => {
    const r = await get(path);
    expect(r.status).toBe(400);
    expect(r.text).not.toContain("root:");
  });
  it("file that does not exist → 404", async () => {
    expect((await get(q("no/such/file.js"))).status).toBe(404);
  });
  it("wrong method → 405", async () => {
    expect((await post("/api/file", {})).status).toBe(405);
  });
});
