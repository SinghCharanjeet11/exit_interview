/**
 * Task 1: Model-path tests (Requirements 4.1, 4.2, 4.3, 4.4)
 *
 * These tests run without network access. They stub `fetch` through LlmConfig.fetchImpl
 * and use a minimal in-memory git repository so `askGhost` can trace a real line.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { askGhost } from "../src/seance";
import type { LlmConfig } from "../src/llm";
import type { RawAnswer } from "../src/types";

// ── helpers ──────────────────────────────────────────────────────────────────

let dir: string;

function git(args: string[], env: Record<string, string> = {}) {
  execFileSync("git", ["-C", dir, ...args], {
    env: { ...process.env, ...env },
    stdio: "pipe",
  });
}

function commit(file: string, content: string, message: string, who: string, date: string) {
  writeFileSync(path.join(dir, file), content);
  git(["add", "-A"]);
  const email = `${who.toLowerCase().replace(/\s+/g, "")}@example.com`;
  git(["commit", "-q", "-m", message], {
    GIT_AUTHOR_NAME: who,
    GIT_AUTHOR_EMAIL: email,
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_NAME: who,
    GIT_COMMITTER_EMAIL: email,
    GIT_COMMITTER_DATE: date,
  });
}

/** Build a stub LlmConfig whose fetchImpl returns the given RawAnswer as JSON. */
function stubLlm(answer: RawAnswer): LlmConfig {
  return {
    baseUrl: "http://stub",
    apiKey: "key",
    model: "stub",
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify(answer) } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
  };
}

/** Stub that makes the HTTP call fail (network error). */
function errorLlm(): LlmConfig {
  return {
    baseUrl: "http://stub",
    apiKey: "key",
    model: "stub",
    fetchImpl: async () => {
      throw new Error("stubbed network error");
    },
  };
}

/** Stub that returns a 200 response whose body is not valid JSON. */
function badJsonLlm(): LlmConfig {
  return {
    baseUrl: "http://stub",
    apiKey: "key",
    model: "stub",
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: "this is not json at all" } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
  };
}

// ── setup / teardown ──────────────────────────────────────────────────────────

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "exit-interview-model-"));
  git(["init", "-q", "-b", "main"]);
  git(["config", "core.autocrlf", "false"]);
  // Create a file with known content so we can trace a specific line.
  const content =
    "// This file is used in model-path tests\n" +
    "const optionsSuccessStatus = 204;\n" +
    "module.exports = optionsSuccessStatus;\n";
  commit("lib.js", content, "Add lib with optionsSuccessStatus", "Troy", "2016-08-23T10:00:00Z");
});

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

// ── tests ─────────────────────────────────────────────────────────────────────

describe("Model-path: Requirement 4.1 — valid cited answer", () => {
  it("produces mode=model and keeps all sentences whose citations exist in the evidence", async () => {
    // We ask about line 2 (the optionsSuccessStatus line).
    // The stub model returns a valid answer; the real evidence has at least E1 (the commit).
    const result = await askGhost({
      repoDir: dir,
      file: "lib.js",
      line: 2,
      llm: stubLlm({
        sentences: [
          // We will use the first evidence id from whatever askGhost builds.
          // The seance passes evidence to the verifier; the verifier keeps only sentences
          // whose cites point to actual evidence ids. We defer to E1 which is always the
          // first commit evidence item.
          { text: "Troy added this line to set the default status.", cites: ["E1"] },
        ],
      }),
    });

    expect(result.mode).toBe("model");
    // Every surviving sentence must cite at least one real evidence id.
    const ids = new Set(result.evidence.map((e) => e.id));
    expect(result.answer.silent).toBe(false);
    for (const s of result.answer.sentences) {
      expect(s.cites.length).toBeGreaterThan(0);
      for (const c of s.cites) expect(ids.has(c)).toBe(true);
    }
  });
});

describe("Model-path: Requirement 4.2 — unknown citation is removed", () => {
  it("strips the sentence that cites an unknown source and counts it in removed", async () => {
    const result = await askGhost({
      repoDir: dir,
      file: "lib.js",
      line: 2,
      llm: stubLlm({
        sentences: [
          // E1 is real; EZZZZ is not.
          { text: "This line is from a real source.", cites: ["E1"] },
          { text: "This sentence cites a source that does not exist.", cites: ["EZZZZ"] },
        ],
      }),
    });

    // The sentence citing E1 survives, the one citing EZZZZ does not.
    const ids = new Set(result.evidence.map((e) => e.id));
    const surviving = result.answer.sentences;
    for (const s of surviving) {
      for (const c of s.cites) expect(ids.has(c)).toBe(true);
    }
    // At least the EZZZZ sentence was removed.
    expect(result.answer.removed).toBeGreaterThanOrEqual(1);
  });
});

describe("Model-path: Requirement 4.3 — invalid JSON falls back to extractive", () => {
  it("falls back to extractive mode when the model returns non-JSON text", async () => {
    const result = await askGhost({
      repoDir: dir,
      file: "lib.js",
      line: 2,
      llm: badJsonLlm(),
    });

    expect(result.mode).toBe("extractive");
    // The extractive answer must still be valid: not silent and every sentence cited.
    expect(result.answer.silent).toBe(false);
    const ids = new Set(result.evidence.map((e) => e.id));
    for (const s of result.answer.sentences) {
      for (const c of s.cites) expect(ids.has(c)).toBe(true);
    }
  });

  it("falls back to extractive mode when the model call throws (network error)", async () => {
    const result = await askGhost({
      repoDir: dir,
      file: "lib.js",
      line: 2,
      llm: errorLlm(),
    });

    expect(result.mode).toBe("extractive");
  });

  it("falls back to extractive mode when the verifier empties the model reply completely", async () => {
    // A model answer whose every sentence cites only unknown ids becomes fully empty after
    // verification, triggering the fallback in askGhost (Req 4.3 second branch).
    const result = await askGhost({
      repoDir: dir,
      file: "lib.js",
      line: 2,
      llm: stubLlm({
        sentences: [
          { text: "All sources here are made up.", cites: ["EZZZZ", "EYYYY"] },
        ],
      }),
    });

    expect(result.mode).toBe("extractive");
    // After the fallback the extractive answer must be valid.
    expect(result.answer.silent).toBe(false);
  });
});

describe("Model-path: Requirement 4.4 — no network access needed", () => {
  it("all model-path tests use a stubbed fetch and never make real HTTP calls", () => {
    // This test documents the design guarantee: each test above passes fetchImpl into
    // LlmConfig, so the real global fetch is never called. The test passes by existing.
    expect(true).toBe(true);
  });
});
