import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { parseRawAnswer, verifyAnswer } from "../src/verify";
import type { Evidence, RawAnswer } from "../src/types";

const evidenceArb = fc
  .array(fc.stringMatching(/^[a-z ]{5,60}$/), { minLength: 0, maxLength: 6 })
  .map((texts): Evidence[] =>
    texts.map((text, i) => ({ id: `E${i + 1}`, kind: "commit", author: "ada", date: "2020-01-01", url: `u${i}`, text })),
  );

const citeArb = fc.oneof(fc.constantFrom("E1", "E2", "E3", "E4", "E5", "E6", "E7", "E99"), fc.string({ maxLength: 4 }));
const rawArb: fc.Arbitrary<RawAnswer> = fc.record({
  sentences: fc.array(
    fc.record({
      text: fc.oneof(fc.stringMatching(/^[A-Za-z ,.]{0,60}$/), fc.constant("   ")),
      cites: fc.array(citeArb, { maxLength: 4 }),
    }),
    { maxLength: 6 },
  ),
});

describe("verifyAnswer (property-based)", () => {
  it("Req 5.1/5.2: every surviving sentence cites only ids that exist, at least once", () => {
    fc.assert(
      fc.property(rawArb, evidenceArb, (raw, ev) => {
        const ids = new Set(ev.map((e) => e.id));
        for (const s of verifyAnswer(raw, ev).sentences) {
          expect(s.cites.length).toBeGreaterThan(0);
          for (const c of s.cites) expect(ids.has(c)).toBe(true);
          expect(new Set(s.cites).size).toBe(s.cites.length);
        }
      }),
    );
  });

  it("Req 5.3: silent exactly when nothing survives", () => {
    fc.assert(
      fc.property(rawArb, evidenceArb, (raw, ev) => {
        const v = verifyAnswer(raw, ev);
        expect(v.silent).toBe(v.sentences.length === 0);
        expect(v.sentences.length + v.removed).toBe(raw.sentences.length);
      }),
    );
  });

  it("Req 5.4: verification is idempotent", () => {
    fc.assert(
      fc.property(rawArb, evidenceArb, (raw, ev) => {
        const once = verifyAnswer(raw, ev);
        const twice = verifyAnswer({ sentences: once.sentences }, ev);
        expect(twice.sentences).toEqual(once.sentences);
        expect(twice.silent).toBe(once.silent);
        expect(twice.removed).toBe(0);
      }),
    );
  });

  it("never invents text: output sentences come from the input", () => {
    fc.assert(
      fc.property(rawArb, evidenceArb, (raw, ev) => {
        const inputs = new Set(raw.sentences.map((s) => s.text.trim()));
        for (const s of verifyAnswer(raw, ev).sentences) expect(inputs.has(s.text)).toBe(true);
      }),
    );
  });

  it("with no evidence the ghost is always silent", () => {
    fc.assert(fc.property(rawArb, (raw) => { expect(verifyAnswer(raw, []).silent).toBe(true); }));
  });

  it("rule 7: a quote must appear in the cited evidence", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z]{4,10} [a-z]{4,10} [a-z]{4,10}$/), fc.stringMatching(/^[a-z]{12,20}$/), (real, fake) => {
        const ev: Evidence[] = [{ id: "E1", kind: "commit", author: "a", date: "d", url: "u", text: `we saw ${real} in prod` }];
        const ok = verifyAnswer({ sentences: [{ text: `I wrote "${real}".`, cites: ["E1"] }] }, ev);
        const bad = verifyAnswer({ sentences: [{ text: `I wrote "${fake} invented".`, cites: ["E1"] }] }, ev);
        expect(ok.sentences).toHaveLength(1);
        expect(bad.silent).toBe(true);
      }),
    );
  });
});

describe("parseRawAnswer", () => {
  it("never throws on arbitrary text", () => {
    fc.assert(fc.property(fc.string(), (s) => { expect(Array.isArray(parseRawAnswer(s).sentences)).toBe(true); }));
  });

  it("reads JSON wrapped in code fences", () => {
    const raw = parseRawAnswer('```json\n{"sentences":[{"text":"Hi","cites":["E1",2]}]}\n```');
    expect(raw).toEqual({ sentences: [{ text: "Hi", cites: ["E1"] }] });
  });
});
