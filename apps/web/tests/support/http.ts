/** Helpers for API tests against a running server (TEST_BASE_URL, default http://localhost:3123). */
export const BASE = process.env.TEST_BASE_URL ?? "http://localhost:3123";

let n = 0;
/** A fresh documentation-range address per call, so rate-limit buckets never leak between tests. */
export const ip = () => `198.51.100.${(n++ % 250) + 1}`;

export async function get(path: string, headers: Record<string, string> = {}) {
  const res = await fetch(BASE + path, { headers: { "x-forwarded-for": ip(), ...headers } });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  return { res, status: res.status, text, json: json as Record<string, unknown> };
}

export async function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip(), ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* NDJSON or text */
  }
  return { res, status: res.status, text, json: json as Record<string, unknown> };
}

/** Parse an NDJSON body into its events. */
export const events = (text: string) =>
  text
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l) as { stage: string; [k: string]: unknown });

/** True when any key named "email" appears anywhere in a value (contributor emails must never leave the server). */
export function hasEmailKey(v: unknown): boolean {
  if (Array.isArray(v)) return v.some(hasEmailKey);
  if (v && typeof v === "object") return Object.entries(v).some(([k, x]) => /email/i.test(k) || hasEmailKey(x));
  return false;
}
