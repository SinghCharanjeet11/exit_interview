import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fc from "fast-check";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { busFactor, collectRepoStats, ghostsFrom, hauntedFilesFrom, isDeparted } from "../src/ghosts";
import { askGhost, extractiveAnswer } from "../src/seance";
import { isValidSlug } from "../src/repo";
import { verifyAnswer } from "../src/verify";

describe("busFactor (property-based)", () => {
  const counts = fc.array(fc.integer({ min: 1, max: 10_000 }), { minLength: 1, maxLength: 12 });

  it("Req 2.2: is between 1 and the number of authors", () => {
    fc.assert(
      fc.property(counts, (c) => {
        const bf = busFactor(c);
        expect(bf).toBeGreaterThanOrEqual(1);
        expect(bf).toBeLessThanOrEqual(c.length);
      }),
    );
  });

  it("does not depend on author order", () => {
    fc.assert(fc.property(counts, (c) => { expect(busFactor([...c].reverse())).toBe(busFactor(c)); }));
  });

  it("a single author always has bus factor 1", () => {
    fc.assert(fc.property(fc.integer({ min: 1 }), (n) => { expect(busFactor([n])).toBe(1); }));
  });

  it("an author with more than half the lines gives bus factor 1", () => {
    fc.assert(
      fc.property(counts, (c) => {
        const rest = c.reduce((s, n) => s + n, 0);
        expect(busFactor([rest + 1, ...c])).toBe(1);
      }),
    );
  });
});

describe("isDeparted", () => {
  it("is monotonic: a longer threshold never makes someone departed", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2000 }), fc.integer({ min: 0, max: 2000 }), fc.integer({ min: 0, max: 3000 }), (d1, d2, gap) => {
        const head = "2024-01-01T00:00:00Z";
        const last = new Date(Date.parse(head) - gap * 86_400_000).toISOString();
        const [lo, hi] = d1 < d2 ? [d1, d2] : [d2, d1];
        if (isDeparted(last, head, hi)) expect(isDeparted(last, head, lo)).toBe(true);
      }),
    );
  });
});

describe("isValidSlug", () => {
  it("Req 4.1: rejects path tricks and accepts real names", () => {
    expect(isValidSlug("expressjs", "express")).toBe(true);
    expect(isValidSlug("a", "..")).toBe(false);
    expect(isValidSlug("../x", "y")).toBe(false);
    expect(isValidSlug("x", "y/z")).toBe(false);
    expect(isValidSlug("-x", "y")).toBe(false);
  });
});

let dir: string;
function git(args: string[], env: Record<string, string> = {}) {
  execFileSync("git", ["-C", dir, ...args], { env: { ...process.env, ...env }, stdio: "pipe" });
}
function commit(file: string, content: string, message: string, who: string, date: string) {
  writeFileSync(path.join(dir, file), content);
  git(["add", "-A"]);
  const email = `${who.toLowerCase()}@example.com`;
  git(["commit", "-q", "-m", message], {
    GIT_AUTHOR_NAME: who, GIT_AUTHOR_EMAIL: email, GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_NAME: who, GIT_COMMITTER_EMAIL: email, GIT_COMMITTER_DATE: date,
  });
}

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "exit-interview-ghosts-"));
  git(["init", "-q", "-b", "main"]);
  git(["config", "core.autocrlf", "false"]);
  const big = Array.from({ length: 30 }, (_, i) => `line ${i}`).join("\n") + "\n";
  commit("legacy.js", big, "Add legacy billing", "Ada", "2018-01-01T00:00:00Z");
  commit("app.js", big, "Add app", "Grace", "2024-05-01T00:00:00Z");
  commit("legacy.js", big.replace("line 3", "line three"), "Clarify billing step", "Grace", "2024-06-01T00:00:00Z");
  commit(".exitinterview-ignore", "mallory@example.com\n", "Opt out", "Grace", "2024-06-02T00:00:00Z");
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("ghosts and haunted files (integration)", () => {
  it("Req 1.2: marks long-gone contributors as departed", async () => {
    const ghosts = ghostsFrom(await collectRepoStats(dir));
    const ada = ghosts.find((g) => g.name === "Ada")!;
    const grace = ghosts.find((g) => g.name === "Grace")!;
    expect(ada.departed).toBe(true);
    expect(grace.departed).toBe(false);
    expect(ada.topFiles[0]?.file).toBe("legacy.js");
  });

  it("Req 2.1/2.3: legacy.js is the most haunted file", async () => {
    const files = hauntedFilesFrom(await collectRepoStats(dir));
    expect(files[0]?.file).toBe("legacy.js");
    expect(files[0]!.departedShare).toBeGreaterThan(0.9);
    expect(files.find((f) => f.file === "app.js")?.departedShare).toBe(0);
  });

  it("Req 3.1–3.3: askGhost works offline with a fully cited extractive answer", async () => {
    const r = await askGhost({ repoDir: dir, file: "legacy.js", line: 4 });
    expect(r.mode).toBe("extractive");
    expect(r.ghost?.name).toBe("Grace");
    expect(r.answer.silent).toBe(false);
    for (const s of r.answer.sentences) expect(s.cites.length).toBeGreaterThan(0);
  });
});

describe("extractiveAnswer", () => {
  it("always survives verification", () => {
    fc.assert(
      fc.property(fc.array(fc.stringMatching(/^[A-Za-z ]{1,40}$/), { maxLength: 6 }), (titles) => {
        const ev = titles.map((t, i) => ({ id: `E${i + 1}`, kind: "commit" as const, author: "ada", date: "2020-01-01", url: `u${i}`, title: t, text: t }));
        const v = verifyAnswer(extractiveAnswer(ev), ev);
        expect(v.removed).toBe(0);
      }),
    );
  });

  const kinds = ["commit", "pull-request", "issue", "comment", "review-comment"] as const;
  const item = fc.record({
    kind: fc.constantFrom(...kinds),
    title: fc.oneof(fc.string({ maxLength: 60 }), fc.string({ maxLength: 40 }).map((s) => `PR #12: ${s}`), fc.constant('say "hi" there')),
    text: fc.string({ maxLength: 120 }),
    num: fc.integer({ min: 1, max: 999 }),
    focus: fc.boolean(),
  });

  it("survives verification for any mix of kinds, prefixes and quote marks, with a focus commit", () => {
    fc.assert(
      fc.property(fc.array(item, { maxLength: 8 }), (items) => {
        const ev = items.map((x, i) => ({
          id: `E${i + 1}`,
          kind: x.kind,
          author: "ada",
          date: "2016-08-23T10:00:00Z",
          url: `https://github.com/o/r/${x.kind === "issue" ? "issues" : "pull"}/${x.num}`,
          title: x.title,
          text: x.text,
          via: x.focus ? "abc123" : "other",
        }));
        const raw = extractiveAnswer(ev, "abc123");
        const v = verifyAnswer(raw, ev);
        expect(v.removed).toBe(0);
        expect(raw.sentences.length).toBeLessThanOrEqual(4);
      }),
    );
  });

  it("leads with who wrote the line and what it settled", () => {
    const ev = [
      { id: "E1", kind: "commit" as const, author: "Troy", date: "2016-08-23", url: "https://github.com/o/r/commit/abc", title: "fix #66 #73; publish", text: "fix #66 #73; publish", via: "abc" },
      { id: "E2", kind: "issue" as const, author: "Sam", date: "2016-04-19", url: "https://github.com/o/r/issues/73", title: "Issue #73: Preflight status should be configurable", text: "body", via: "abc" },
    ];
    const first = extractiveAnswer(ev, "abc").sentences[0]!;
    expect(first.text).toBe('Troy wrote this line in Aug 2016 in a commit titled "fix #66 #73; publish", to settle issue #73: "Preflight status should be configurable".');
    expect(first.cites).toEqual(["E1", "E2"]);
  });
});
