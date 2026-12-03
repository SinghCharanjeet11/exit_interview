import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { assessFinding, signalsFor, type FindingFacts, type FactRef } from "../src/risk";

const base: FindingFacts = {
  subject: "Add HTTP client",
  body: "",
  commitUrl: "https://github.com/acme/api/commit/abc",
  area: "code",
  refs: [],
  reviews: null,
  testsInCommit: [],
  lineage: null,
};
const issue = (n: number, extra: Partial<FactRef> = {}): FactRef => ({ number: n, kind: "issue", url: `https://github.com/acme/api/issues/${n}`, closing: false, ...extra });
const pr = (n: number, extra: Partial<FactRef> = {}): FactRef => ({ number: n, kind: "pull-request", url: `https://github.com/acme/api/pull/${n}`, closing: false, ...extra });

describe("assessFinding: priority (risk findings Req 2.2–2.5)", () => {
  it("a one-line commit with nothing linked is low priority and weak evidence", () => {
    const a = assessFinding(base);
    expect(a).toMatchObject({ documented: false, priority: "low", evidence: "weak", actions: [] });
  });

  it("a closing reference that was read is high priority with strong evidence", () => {
    const a = assessFinding({ ...base, subject: "Make preflight status configurable", refs: [issue(73, { closing: true, title: "Preflight success statusCode should be configurable" })] });
    expect(a.priority).toBe("high");
    expect(a.evidence).toBe("strong");
    expect(a.priorityReason).toContain("Closes issue #73");
    expect(a.signals.map((s) => s.type)).toContain("closes-issue");
    expect(a.actions[0]).toBe("Read issue #73 and check that its scenario still works after this change.");
  });

  it("a closing reference GitHub could not read is still high, with partial evidence and an unknown", () => {
    const a = assessFinding({ ...base, refs: [issue(7, { closing: true })] });
    expect(a.priority).toBe("high");
    expect(a.evidence).toBe("partial");
    expect(a.unknowns[0]).toMatch(/could not be read/);
  });

  it("an explained commit without bug, security or test signals is medium", () => {
    const a = assessFinding({ ...base, subject: "Use a map for headers", body: "Lookups were linear and the header list grows with every plugin we add." });
    expect(a.priority).toBe("medium");
    expect(a.evidence).toBe("partial");
    expect(a.unknowns).toContain("No issue or pull request is linked, so the reason rests on the commit message alone.");
  });

  it("bug-fix wording needs a link to be high", () => {
    const unlinked = assessFinding({ ...base, subject: "Fix crash when origin is missing", body: "The middleware threw when the Origin header was absent from requests." });
    expect(unlinked.priority).toBe("medium");
    const linked = assessFinding({ ...base, subject: "Fix crash when origin is missing", refs: [pr(12, { title: "Fix crash", body: "Requests without an Origin header crashed the server in production." })] });
    expect(linked.priority).toBe("high");
    expect(linked.signals.find((s) => s.type === "bug-fix")?.label).toBe('Mentions a bug fix ("Fix")');
  });

  it("a housekeeping subject is not read as a bug fix", () => {
    const a = assessFinding({ ...base, subject: "Fix typo in comment", refs: [pr(3, { title: "Fix typo in comment" })] });
    expect(a.signals.map((s) => s.type)).not.toContain("bug-fix");
    expect(a.priority).toBe("medium");
  });

  it("security wording is high and asks for a security review", () => {
    const a = assessFinding({ ...base, subject: "Reject unknown origins", refs: [pr(40, { title: "Close CORS bypass for null origin", body: "A null origin could bypass the allow list." })] });
    expect(a.priority).toBe("high");
    expect(a.actions).toContain("Ask someone who knows the security rules of this area to review the change.");
    expect(a.signals.find((s) => s.type === "security")?.detail).toMatch(/word match, not a confirmed security fix/);
  });

  it("a test changed in a documented commit is high and suggests running it", () => {
    const a = assessFinding({ ...base, body: "Retry three times because the payments gateway drops requests.", testsInCommit: ["test/client.test.js"] });
    expect(a.priority).toBe("high");
    expect(a.actions).toContain("Run test/client.test.js: it was changed together with these lines.");
    expect(a.unknowns.join(" ")).not.toMatch(/No test was changed/);
  });

  it("direct signals in tests or docs stay medium", () => {
    const a = assessFinding({ ...base, area: "docs", refs: [issue(9, { closing: true, title: "Docs are wrong" })] });
    expect(a.priority).toBe("medium");
    expect(a.priorityReason).toMatch(/documentation/);
  });

  it("a revert and a reviewed pull request are signals, not high priority on their own", () => {
    const a = assessFinding({
      ...base,
      subject: 'Revert "Drop legacy header"',
      body: "This reverts commit 1234567890abcdef1234567890abcdef12345678.",
      lineage: { kind: "revert", sha: "1234567890abcdef1234567890abcdef12345678" },
      refs: [pr(5, { title: "Revert header change" })],
      reviews: { pr: 5, url: "https://github.com/acme/api/pull/5", count: 2 },
    });
    expect(a.signals.map((s) => s.type)).toEqual(expect.arrayContaining(["revert", "reviewed", "linked-pr"]));
    expect(a.evidence).toBe("strong");
  });

  it("shallow history adds an unknown", () => {
    expect(assessFinding({ ...base, historyLimited: true }).unknowns).toContain("The clone has shallow history, so older commits may be missing.");
  });

  it("untraced lines have unavailable evidence", () => {
    expect(assessFinding({ ...base, traced: false }).evidence).toBe("unavailable");
  });
});

describe("signalsFor", () => {
  it("quotes compatibility words with where they were found", () => {
    const s = signalsFor({ ...base, refs: [pr(66, { title: "Preflight fails in IE11" })] });
    const compat = s.find((x) => x.type === "compatibility")!;
    expect(compat.label).toBe('Mentions compatibility ("IE11")');
    expect(compat.urls).toEqual(["https://github.com/acme/api/pull/66"]);
  });
  it("does not read 'author' as an auth signal or 'prefix' as a fix", () => {
    const s = signalsFor({ ...base, subject: "Add author prefix to the log line" });
    expect(s).toEqual([]);
  });
});

/* ---------------- properties ---------------- */

const ref = fc.record({
  number: fc.integer({ min: 1, max: 999 }),
  kind: fc.constantFrom("issue" as const, "pull-request" as const, "unknown" as const),
  url: fc.constant("https://github.com/acme/api/issues/1"),
  closing: fc.boolean(),
  title: fc.option(fc.constantFrom("Fix crash", "Security: escape output", "Support IE 11", "Rename variable", "Typo"), { nil: undefined }),
  body: fc.option(fc.string({ maxLength: 80 }), { nil: undefined }),
});
const facts = fc.record({
  subject: fc.constantFrom("Add client", "Fix bug in parser", "Fix typo", "Revert \"x\"", "Security fix", "Tidy"),
  body: fc.constantFrom("", "short", "The upstream gateway drops one request in fifty, so we retry three times."),
  commitUrl: fc.constant("https://github.com/acme/api/commit/abc"),
  area: fc.constantFrom("code" as const, "test" as const, "config" as const, "docs" as const),
  refs: fc.array(ref, { maxLength: 3 }),
  reviews: fc.option(fc.record({ pr: fc.integer({ min: 1, max: 99 }), url: fc.constant("https://github.com/acme/api/pull/1"), count: fc.integer({ min: 0, max: 5 }) }), { nil: null }),
  testsInCommit: fc.array(fc.constantFrom("test/a.test.js", "spec/b_spec.rb"), { maxLength: 2 }),
  lineage: fc.constant(null),
  historyLimited: fc.boolean(),
});

describe("assessFinding properties", () => {
  it("never high without a direct signal, never high for undocumented lines, never high in docs or tests", () => {
    fc.assert(
      fc.property(facts, (f) => {
        const a = assessFinding(f);
        if (a.priority !== "high") return;
        const types = a.signals.map((s) => s.type);
        const direct = types.includes("closes-issue") || types.includes("security") || types.includes("test-changed") || (types.includes("bug-fix") && f.refs.length > 0);
        expect(direct).toBe(true);
        expect(a.documented).toBe(true);
        expect(["code", "config"]).toContain(f.area);
        expect(["strong", "partial"]).toContain(a.evidence);
      }),
    );
  });

  it("low priority exactly when undocumented, and low findings suggest nothing", () => {
    fc.assert(
      fc.property(facts, (f) => {
        const a = assessFinding(f);
        expect(a.priority === "low").toBe(!a.documented);
        if (a.priority === "low") expect(a.actions).toEqual([]);
        expect(a.actions.length).toBeLessThanOrEqual(3);
      }),
    );
  });

  it("is deterministic and every label has a reason", () => {
    fc.assert(
      fc.property(facts, (f) => {
        const a = assessFinding(f);
        expect(assessFinding(f)).toEqual(a);
        expect(a.priorityReason.length).toBeGreaterThan(10);
        expect(a.evidenceReason.length).toBeGreaterThan(10);
        expect(JSON.stringify(a)).not.toMatch(/\bsafe\b|probab|\d+%/i);
      }),
    );
  });
});
