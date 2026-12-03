import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { mdCode, mdFence, mdLink, mdText } from "../src/markdown";

/** True when an unescaped character from `chars` appears (an odd run of backslashes escapes it). */
const unescaped = (s: string, chars: string) => {
  for (let i = 0; i < s.length; i++) {
    if (!chars.includes(s[i]!)) continue;
    let k = i - 1;
    let n = 0;
    while (k >= 0 && s[k] === "\\") (n++, k--);
    if (n % 2 === 0) return true;
  }
  return false;
};

const hostile = fc.oneof(
  fc.string(),
  fc.constantFrom(
    "@octocat please look",
    "cc @org/security-team",
    "Fixes #1 #2 #3 and owner/repo#4, GH-5",
    "[click me](https://evil.example)",
    "![x](https://evil.example/pixel.png)",
    "<img src=x onerror=alert(1)>",
    "```\n## injected heading\n```",
    "# heading\n- list",
    "a\\[b](c)",
    "| a | b |",
    "~~gone~~ **bold** _it_",
  ),
);

describe("mdText", () => {
  it("never leaves an unescaped link, image, HTML, emphasis, table or code character", () => {
    fc.assert(fc.property(hostile, (s) => !unescaped(mdText(s), "[]<>`*_|~")));
  });

  it("never leaves an @mention or an issue reference GitHub would act on", () => {
    fc.assert(
      fc.property(hostile, (s) => {
        const out = mdText(s);
        return !/@[A-Za-z0-9]/.test(out) && !/#\d/.test(out) && !/\bGH-\d/i.test(out);
      }),
    );
  });

  it("is always one line", () => {
    fc.assert(fc.property(hostile, (s) => !/[\r\n]/.test(mdText(s))));
  });

  it("keeps ordinary text readable", () => {
    expect(mdText("Fix crash when a header is missing (see the docs)!")).toBe("Fix crash when a header is missing (see the docs)!");
    expect(mdText("# heading")).toBe("\\# heading");
  });
});

describe("mdFence", () => {
  it("content can never close the fence", () => {
    fc.assert(
      fc.property(fc.array(fc.oneof(fc.string(), fc.stringMatching(/^`{1,12}[a-z]*$/))), (lines) => {
        const out = mdFence(lines);
        const fence = out[0]!;
        const body = out.slice(1, -1);
        return out.at(-1) === fence && body.every((l) => !l.trimStart().startsWith(fence));
      }),
    );
  });

  it("indents every line, fences included", () => {
    expect(mdFence(["a", "```"], "  ")).toEqual(["  ````", "  a", "  ```", "  ````"]);
  });
});

describe("mdCode and mdLink", () => {
  it("inline code survives backticks", () => {
    expect(mdCode("a`b")).toBe("``a`b``");
    expect(mdCode("`x`")).toBe("`` `x` ``");
  });

  it("links only to https, and escapes the label", () => {
    expect(mdLink("#33", "https://github.com/o/r/issues/33")).toBe("[#​33](https://github.com/o/r/issues/33)");
    expect(mdLink("x", "javascript:alert(1)")).toBe("x");
    expect(mdLink("x", "https://a.example/a)b")).toBe("x");
    expect(mdLink("[x](y)", "https://ok.example")).toBe("[\\[x\\](y)](https://ok.example)");
  });
});
