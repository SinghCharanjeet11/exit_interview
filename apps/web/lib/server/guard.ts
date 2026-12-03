import "server-only";
import { UserError } from "./respond";

/**
 * Abuse protection for routes that run git. Two layers:
 *  1. A per-client sliding window (rateLimit), keyed by the address the proxy reports.
 *  2. A global cap on concurrent heavy work (heavy), which still holds when a client
 *     rotates addresses, so one script cannot exhaust CPU or disk.
 * State is in memory: right for one server instance, documented as a limit in the audit.
 */

export type Bucket = "read" | "explain" | "check" | "open" | "handover" | "feedback" | "followup";

const LIMITS: Record<Bucket, { max: number; windowMs: number }> = {
  read: { max: 240, windowMs: 60_000 }, // files, lists, reports
  explain: { max: 40, windowMs: 60_000 }, // one trace + GitHub reads per call
  check: { max: 8, windowMs: 60_000 }, // traces many lines
  open: { max: 12, windowMs: 10 * 60_000 }, // may clone a repository
  handover: { max: 10, windowMs: 60_000 }, // git log per held file + GitHub titles
  feedback: { max: 30, windowMs: 10 * 60_000 }, // appends one line to a capped file
  followup: { max: 15, windowMs: 60_000 }, // a trace, wider GitHub reads and at most one model call
};

const hits = new Map<string, number[]>();

/**
 * The client's address. A proxy appends the address it saw to X-Forwarded-For, so the entries
 * a client sends itself come first and can be anything. Read the entry added by our own proxy:
 * TRUSTED_PROXIES from the end (default 1, one load balancer in front). Else a fixed key.
 */
export function clientKey(req: Request): string {
  const hops = Math.max(1, Math.min(5, Number(process.env.TRUSTED_PROXIES) || 1));
  const chain = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const fwd = chain.length ? chain[Math.max(0, chain.length - hops)] : undefined;
  const real = req.headers.get("x-real-ip")?.trim();
  return (fwd || real || "direct").slice(0, 64);
}

/** Throw 429 with Retry-After when this client used up the bucket. */
export function rateLimit(req: Request, bucket: Bucket, now = Date.now()): void {
  if (process.env.RATE_LIMIT === "off") return;
  const { max, windowMs } = LIMITS[bucket];
  const key = `${bucket}:${clientKey(req)}`;
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    const retry = Math.max(1, Math.ceil((windowMs - (now - recent[0]!)) / 1000));
    hits.set(key, recent);
    throw new UserError("Too many requests from your address. Wait a moment and try again.", 429, { "Retry-After": String(retry) });
  }
  recent.push(now);
  hits.set(key, recent);
  // Keep the map small: drop idle keys now and then.
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < 10 * 60_000)) hits.delete(k);
}

const HEAVY_MAX = Number(process.env.HEAVY_CONCURRENCY ?? 4);
const QUEUE_MAX = 16;
let running = 0;
const waiting: (() => void)[] = [];

/** Run git-heavy work with at most HEAVY_MAX at once; refuse with 503 when the queue is full. */
export async function heavy<T>(work: () => Promise<T>): Promise<T> {
  if (running >= HEAVY_MAX) {
    if (waiting.length >= QUEUE_MAX) throw new UserError("The server is busy reading other repositories. Try again in a minute.", 503, { "Retry-After": "30" });
    await new Promise<void>((resolve) => waiting.push(resolve));
  }
  running++;
  try {
    return await work();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

/** Parse a small JSON body: JSON content type, at most `maxBytes`, an object at the top. */
export async function jsonBody(req: Request, maxBytes = 8_192): Promise<Record<string, unknown>> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) throw new UserError("Send the request body as JSON.", 415);
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > maxBytes) throw new UserError("The request body is too large.", 413);
  const raw = await req.text();
  if (new TextEncoder().encode(raw).length > maxBytes) throw new UserError("The request body is too large.", 413);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new UserError("The request body isn't valid JSON.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new UserError("The request body must be a JSON object.");
  return parsed as Record<string, unknown>;
}

/** Test hook: forget all counters. */
export function resetGuards() {
  hits.clear();
}
