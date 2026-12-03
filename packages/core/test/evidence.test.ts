import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { assignIds, buildEvidence, prNumberFromSubject, truncate, type EvidenceDraft } from "../src/evidence";
import { GitHubClient } from "../src/github";
import type { LineTrace, TracedCommit } from "../src/types";

const draftArb: fc.Arbitrary<EvidenceDraft> = fc.record({
  kind: fc.constantFrom("commit", "pull-request", "issue", "comment", "review-comment"),
  author: fc.string({ maxLength: 8 }),
  date: fc.date({ min: new Date("2010-01-01"), max: new Date("2026-01-01") }).map((d) => d.toISOString()),
  url: fc.constantFrom("a", "b", "c", "d", "e", "f", "g"),
  text: fc.string({ maxLength: 20 }),
});

describe("assignIds (property-based)", () => {
  it("Req 4.1: ids are E1..En, unique, one per URL", () => {
    fc.assert(
      fc.property(fc.array(draftArb, { maxLength: 15 }), (drafts) => {
        const ev = assignIds(drafts);
        expect(ev.map((e) => e.id)).toEqual(ev.map((_, i) => `E${i + 1}`));
        expect(new Set(ev.map((e) => e.url)).size).toBe(ev.length);
        expect(ev.length).toBe(new Set(drafts.map((d) => d.url)).size);
      }),
    );
  });

  it("is deterministic regardless of input order (for distinct URLs)", () => {
    fc.assert(
      fc.property(fc.uniqueArray(draftArb, { selector: (d) => d.url, maxLength: 7 }), (drafts) => {
        const reversed = assignIds([...drafts].reverse());
        expect(assignIds(drafts)).toEqual(reversed);
      }),
    );
  });

  it("orders items oldest first", () => {
    fc.assert(
      fc.property(fc.array(draftArb, { maxLength: 15 }), (drafts) => {
        const dates = assignIds(drafts).map((e) => e.date);
        expect([...dates].sort()).toEqual(dates);
      }),
    );
  });
});

describe("truncate", () => {
  it("Req 4.3: never exceeds the limit", () => {
    fc.assert(fc.property(fc.string(), fc.integer({ min: 1, max: 50 }), (s, n) => { expect(truncate(s, n).length).toBeLessThanOrEqual(n); }));
  });
});

describe("prNumberFromSubject", () => {
  it("reads squash-merge suffixes", () => {
    expect(prNumberFromSubject("Retry upstream calls (#812)")).toBe(812);
    expect(prNumberFromSubject("Fix #812 in parser")).toBeNull();
  });
});

const commit = (sha: string, subject: string, body = ""): TracedCommit => ({
  sha,
  parents: ["p"],
  authorName: "Ada",
  authorEmail: "ada@example.com",
  date: "2019-03-02T10:00:00Z",
  subject,
  body,
  change: { removed: ["return fetch(url);"], added: ["return retry(() => fetch(url), 3);"] },
  noise: false,
  noiseReason: null,
});

const trace: LineTrace = {
  file: "client.js",
  line: 2,
  text: "return retry(() => fetch(url), 3);",
  history: [commit("abc123", "Retry upstream calls", "Fixes #42")],
  meaningful: [commit("abc123", "Retry upstream calls", "Fixes #42")],
  origin: null,
  latest: null,
};

function fakeFetch(routes: Record<string, unknown>, calls: string[]): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);
    const key = Object.keys(routes).find((k) => url.endsWith(k));
    if (!key) return new Response("not found", { status: 404 });
    return new Response(JSON.stringify(routes[key]), { status: 200 });
  }) as typeof fetch;
}

const routes = {
  "/commits/abc123/pulls": [{ number: 7, title: "Retry upstream", body: "Closes #42", html_url: "https://github.com/o/r/pull/7", user: { login: "ada" }, created_at: "2019-03-01T00:00:00Z" }],
  "/pulls/7": { number: 7, title: "Retry upstream", body: "Closes #42", html_url: "https://github.com/o/r/pull/7", user: { login: "ada" }, created_at: "2019-03-01T00:00:00Z" },
  "/pulls/7/reviews?per_page=100": [{ id: 1, body: "Can we cap retries at three? The gateway rate-limits us.", html_url: "https://github.com/o/r/pull/7#r1", user: { login: "grace" }, submitted_at: "2019-03-01T05:00:00Z", state: "COMMENTED" }],
  "/pulls/7/comments?per_page=100": [],
  "/issues/7/comments?per_page=100": [],
  "/issues/42": { number: 42, title: "Payments fail randomly", body: "About 1 in 50 calls to the gateway time out.", html_url: "https://github.com/o/r/issues/42", user: { login: "linus" }, created_at: "2019-02-20T00:00:00Z" },
  "/issues/42/comments?per_page=100": [],
};

describe("buildEvidence", () => {
  it("Req 3.1–3.3: follows commit → PR → review → issue", async () => {
    const gh = new GitHubClient("o", "r", { fetchImpl: fakeFetch(routes, []) });
    const ev = await buildEvidence(trace, gh);
    expect(ev.map((e) => e.kind)).toEqual(["issue", "pull-request", "review-comment", "commit"]);
    expect(ev[0]!.id).toBe("E1");
    expect(ev.find((e) => e.kind === "review-comment")?.text).toContain("cap retries");
  });

  it("Req 3.4: repeated questions hit the cache, not the network", async () => {
    const calls: string[] = [];
    const gh = new GitHubClient("o", "r", { fetchImpl: fakeFetch(routes, calls) });
    await buildEvidence(trace, gh);
    const first = calls.length;
    await buildEvidence(trace, gh);
    expect(calls.length).toBe(first);
  });

  it("Req 3.5: falls back to commit-only evidence when GitHub is down", async () => {
    const down = (async () => {
      throw new Error("network down");
    }) as unknown as typeof fetch;
    const ev = await buildEvidence(trace, new GitHubClient("o", "r", { fetchImpl: down }));
    expect(ev.map((e) => e.kind)).toEqual(["commit"]);
  });

  it("a GitHub response that never arrives is given up on, not waited for forever", async () => {
    const stalled = ((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal!.reason)))) as unknown as typeof fetch;
    const started = Date.now();
    const ev = await buildEvidence(trace, new GitHubClient("o", "r", { fetchImpl: stalled, timeoutMs: 50 }));
    expect(ev.map((e) => e.kind)).toEqual(["commit"]);
    expect(Date.now() - started).toBeLessThan(5_000);
  });

  it("Req 4.4: drops opted-out authors", async () => {
    const gh = new GitHubClient("o", "r", { fetchImpl: fakeFetch(routes, []) });
    const ev = await buildEvidence(trace, gh, { ignore: new Set(["grace"]) });
    expect(ev.some((e) => e.author === "grace")).toBe(false);
  });
});
