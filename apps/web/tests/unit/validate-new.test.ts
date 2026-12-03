import { describe, expect, it } from "vitest";
import { UserError } from "@/lib/server/respond";
import { blobRest, commitSha, compareRange, endLine, feedbackTarget, personName, policyVersion, shortText, verdict } from "@/lib/server/validate";

const rejects = (fn: () => unknown) => expect(fn).toThrow(UserError);

describe("endLine: ranges top to bottom, at most 80 lines", () => {
  it("accepts a range and drops a one-line range", () => {
    expect(endLine(undefined, 5)).toBeUndefined();
    expect(endLine(12, 5)).toBe(12);
    expect(endLine("5", 5)).toBeUndefined();
    expect(endLine(84, 5)).toBe(84);
  });
  it.each([4, 85, "x", 0])("rejects %j", (n) => rejects(() => endLine(n, 5)));
});

describe("compareRange: two safe refs", () => {
  it("accepts specs and compare links", () => {
    expect(compareRange("main...feature/x")).toEqual({ base: "main", head: "feature/x" });
    expect(compareRange("https://github.com/a/b/compare/v1.0...v1.1")).toEqual({ base: "v1.0", head: "v1.1" });
  });
  it.each(["main", "--upload-pack=x...main", "main...a:b", "https://evil.com/a/b/compare/x...y", "a b...c", "", "main...$(id)"])("rejects %j", (s) =>
    rejects(() => compareRange(s)),
  );
});

describe("blobRest, personName, feedback fields", () => {
  it("blob rests need a ref and a path, never traversal", () => {
    expect(blobRest("main/lib/index.js")).toBe("main/lib/index.js");
    for (const bad of ["main", "main/../x", "-x/y", "a\u0000/b"]) rejects(() => blobRest(bad));
  });
  it("names are short text", () => {
    expect(personName(" Ada ")).toBe("Ada");
    rejects(() => personName(""));
    rejects(() => personName("x".repeat(200)));
  });
  it("feedback accepts only its own vocabulary", () => {
    expect(verdict("noisy")).toBe("noisy");
    rejects(() => verdict("great"));
    expect(feedbackTarget("#35")).toBe("#35");
    expect(feedbackTarget("main..dev")).toBe("main...dev");
    rejects(() => feedbackTarget("<script>"));
    expect(commitSha("A".repeat(40))).toBe("a".repeat(40));
    rejects(() => commitSha("abc123"));
    expect(policyVersion("2026-12-03")).toBe("2026-12-03");
    rejects(() => policyVersion("latest"));
    expect(shortText(" too\nmany\tlines ")).toBe("too many lines");
    expect(shortText("x".repeat(400))).toHaveLength(280);
    expect(shortText("   ")).toBeUndefined();
  });
});

import { earlierQuestions, followUpIntent } from "@/lib/server/validate";

describe("follow-ups: intent and earlier questions", () => {
  it("accepts the known follow-ups only", () => {
    for (const i of ["discussion", "before", "reviews", "earlier", "question"]) expect(followUpIntent(i)).toBe(i);
    for (const bad of ["", "delete", 3, null, "QUESTION"]) rejects(() => followUpIntent(bad));
  });
  it("earlier questions: a list of up to four, cleaned and capped", () => {
    expect(earlierQuestions(undefined)).toEqual([]);
    expect(earlierQuestions(["Who reviewed it?", "why\u0000 three?"])).toEqual(["Who reviewed it?", "why three?"]);
    expect(earlierQuestions(["x".repeat(900)])[0]).toHaveLength(300);
    rejects(() => earlierQuestions(["a", "b", "c", "d", "e"]));
    rejects(() => earlierQuestions("not a list"));
    rejects(() => earlierQuestions([1]));
    rejects(() => earlierQuestions([""]));
  });
});
