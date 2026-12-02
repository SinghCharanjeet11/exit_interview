import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fc from "fast-check";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { isTrivialLine, parseRemovedLines } from "../src/diff";

let dir: string;
beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "exit-interview-diff-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** Real `git diff --no-index -U0` between two files. Exit code 1 means "files differ". */
function realDiff(base: string[], next: string[]): string {
  const a = path.join(dir, "a.txt");
  const b = path.join(dir, "b.txt");
  writeFileSync(a, base.map((l) => `${l}\n`).join(""));
  writeFileSync(b, next.map((l) => `${l}\n`).join(""));
  try {
    return execFileSync("git", ["diff", "--no-index", "-U0", "--no-color", "--src-prefix=a/", "--dst-prefix=b/", a, b], { encoding: "utf8" });
  } catch (err) {
    return (err as { stdout: string }).stdout;
  }
}

const word = fc.constantFrom("alpha", "beta", "gamma", "delta", "return x;", "if (a) {", "}", "  retry(3);", "");

describe("parseRemovedLines (property, against real git)", () => {
  it("every reported line exists at the base with the same text, and every removed line is reported once", () => {
    fc.assert(
      fc.property(fc.array(word, { minLength: 1, maxLength: 25 }), fc.array(fc.integer({ min: 0, max: 3 }), { minLength: 25, maxLength: 25 }), (base, ops) => {
        // op 0 keep, 1 delete, 2 replace, 3 keep and insert after
        const next: string[] = [];
        base.forEach((l, i) => {
          const op = ops[i] ?? 0;
          if (op === 0) next.push(l);
          else if (op === 1) return; // deleted
          else if (op === 2) {
            next.push(`${l} // changed ${i}`);
          } else next.push(l, `inserted ${i}`);
        });
        const removed = parseRemovedLines(realDiff(base, next));
        for (const r of removed) expect(r.text).toBe(base[r.line - 1]);
        const lines = removed.map((r) => r.line);
        expect(new Set(lines).size).toBe(lines.length);
        // git may pick a different but equivalent alignment, so compare counts, not positions.
        expect(removed.length).toBe(base.length - (next.length - next.filter((l) => /^inserted |\/\/ changed /.test(l)).length));
      }),
      { numRuns: 40 },
    );
  });
});

describe("parseRemovedLines (examples)", () => {
  const diff = [
    "diff --git a/lib/index.js b/lib/index.js",
    "index 1111111..2222222 100644",
    "--- a/lib/index.js",
    "+++ b/lib/index.js",
    "@@ -12 +11,0 @@ function x() {",
    "-    optionsSuccessStatus: 204",
    "@@ -20,2 +19,2 @@",
    "-  a();",
    "-  b();",
    "+  c();",
    "+  d();",
    "@@ -30,0 +31 @@",
    "+  added();",
    "diff --git a/new.js b/new.js",
    "new file mode 100644",
    "--- /dev/null",
    "+++ b/new.js",
    "@@ -0,0 +1 @@",
    "+hello",
    "diff --git a/old.js b/old.js",
    "deleted file mode 100644",
    "--- a/old.js",
    "+++ /dev/null",
    "@@ -1,2 +0,0 @@",
    "-one",
    "-two",
    "\\ No newline at end of file",
  ].join("\n");

  it("reads base line numbers, marks rewrites, ignores additions and new files", () => {
    expect(parseRemovedLines(diff)).toEqual([
      { file: "lib/index.js", line: 12, text: "    optionsSuccessStatus: 204", replaced: false },
      { file: "lib/index.js", line: 20, text: "  a();", replaced: true },
      { file: "lib/index.js", line: 21, text: "  b();", replaced: true },
      { file: "old.js", line: 1, text: "one", replaced: false },
      { file: "old.js", line: 2, text: "two", replaced: false },
    ]);
  });

  it("treats braces and blank lines as trivial", () => {
    expect(isTrivialLine("  });")).toBe(true);
    expect(isTrivialLine("")).toBe(true);
    expect(isTrivialLine("  optionsSuccessStatus: 204")).toBe(false);
  });
});
