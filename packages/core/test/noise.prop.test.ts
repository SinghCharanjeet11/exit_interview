import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { classifyCommit, normalizeWhitespace } from "../src/noise";

const ws = fc.constantFrom(" ", "  ", "\t", "");
const codeLine = fc.stringMatching(/^[A-Za-z_][A-Za-z0-9_]{0,8}(\([a-z0-9, ]{0,10}\))?;?$/);

/** Re-space a line: same characters, different whitespace. */
const respace = (line: string) =>
  fc.array(ws, { minLength: line.length + 1, maxLength: line.length + 1 }).map((pads) =>
    line
      .replace(/\s+/g, "")
      .split("")
      .map((ch, i) => pads[i] + ch)
      .join("") + pads[line.length],
  );

const subject = fc.constantFrom(
  "Add retry when the upstream times out",
  "Handle empty payloads",
  "Run prettier",
  "Rename helper",
  "Bump lodash from 4.17.20 to 4.17.21",
  "Fix typo",
);

describe("classifyCommit (property-based)", () => {
  it("Req 2.2: a whitespace-only change is always noise, whatever the subject", () => {
    fc.assert(
      fc.property(codeLine, subject, (line, subj) =>
        fc.assert(
          fc.property(respace(line), (spaced) => {
            const r = classifyCommit({ parents: ["a"], subject: subj }, { removed: [line], added: [spaced] });
            expect(r.noise).toBe(true);
          }),
          { numRuns: 5 },
        ),
      ),
      { numRuns: 50 },
    );
  });

  it("Req 2.1: merge commits are always noise", () => {
    fc.assert(
      fc.property(fc.array(fc.string(), { maxLength: 3 }), fc.array(fc.string(), { maxLength: 3 }), subject, (removed, added, subj) => {
        expect(classifyCommit({ parents: ["a", "b"], subject: subj }, { removed, added }).noise).toBe(true);
      }),
    );
  });

  it("a real token change is never noise, even with a formatting subject", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 9999 }), fc.integer({ min: 0, max: 9999 }), (a, b) => {
        fc.pre(a !== b);
        const r = classifyCommit(
          { parents: ["p"], subject: "Run prettier" },
          { removed: [`const timeout = ${a};`], added: [`const timeout = ${b};`] },
        );
        expect(r.noise).toBe(false);
      }),
    );
  });

  it("creating a line is never noise", () => {
    fc.assert(
      fc.property(codeLine, subject, (line, subj) => {
        fc.pre(line.trim().length > 0);
        expect(classifyCommit({ parents: ["p"], subject: subj }, { removed: [], added: [line] }).noise).toBe(false);
      }),
    );
  });

  it("normalizeWhitespace is idempotent", () => {
    fc.assert(
      fc.property(fc.array(fc.string()), (lines) => {
        const once = normalizeWhitespace(lines);
        expect(normalizeWhitespace([once])).toBe(once);
      }),
    );
  });
});

describe("classifyCommit (examples)", () => {
  it("subject rules apply only when tokens are unchanged", () => {
    expect(
      classifyCommit({ parents: ["p"], subject: "Rename module" }, { removed: ["foo(a,b)"], added: ["foo(a, b)"] }).reason,
    ).toBe("whitespace-only");
    expect(
      classifyCommit({ parents: ["p"], subject: "Format code" }, { removed: ['x = "a"'], added: ["x = 'a'"] }).reason,
    ).toBe("formatting");
  });
});

describe("classifyCommit (reshapes)", () => {
  it("splitting a multi-variable declaration under a lint commit is noise", () => {
    const r = classifyCommit(
      { parents: ["p"], subject: "switch to ESLint; clean up" },
      { removed: ["  var vary = require('vary'),", "    defaults = {"], added: ["  var vary = require('vary');"] },
    );
    expect(r).toEqual({ noise: true, reason: "formatting" });
  });

  it("the same reshape without a formatting subject still counts as intent", () => {
    const r = classifyCommit(
      { parents: ["p"], subject: "Use the vary module" },
      { removed: ["  var vary = require('vary'),", "    defaults = {"], added: ["  var vary = require('vary');"] },
    );
    expect(r.noise).toBe(false);
  });
});
