import type { AnswerSentence, Evidence, EvidenceKind, RawAnswer, VerifiedAnswer } from "./types";

export const SILENT_TEXT = "No commit, review or issue explains this line yet.";

/** Evidence trust spec, Req 4.4: a model answer is never longer than this. */
export const MAX_SENTENCES = 8;
export const MAX_SENTENCE_CHARS = 600;

/** Parse model output into a RawAnswer. Anything malformed becomes an empty answer. */
export function parseRawAnswer(text: string): RawAnswer {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return { sentences: [] };
  try {
    const data = JSON.parse(text.slice(start, end + 1)) as { sentences?: unknown };
    if (!Array.isArray(data.sentences)) return { sentences: [] };
    const sentences: AnswerSentence[] = [];
    for (const s of data.sentences) {
      if (!s || typeof s !== "object") continue;
      const { text: t, cites, kind } = s as { text?: unknown; cites?: unknown; kind?: unknown };
      if (typeof t !== "string") continue;
      const sentence: AnswerSentence = { text: t, cites: Array.isArray(cites) ? cites.filter((c): c is string => typeof c === "string") : [] };
      if (kind === "interpretation") sentence.kind = "interpretation";
      sentences.push(sentence);
    }
    return { sentences };
  } catch {
    return { sentences: [] };
  }
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Quoted passages of 8+ characters inside a sentence. */
export function quotesIn(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/[“"]([^”"]{8,})[”"]/g)) if (m[1]) out.push(m[1]);
  return out;
}

/**
 * Evidence trust spec, Req 5.1: claims need the right kind of source.
 * Words inside quotes are what someone else said, so only the sentence's own words count.
 */
const CLAIMS: { name: string; words: RegExp; kinds: EvidenceKind[] }[] = [
  { name: "authorship", words: /\b(wrote|written|added|introduced|committed|authored)\b/i, kinds: ["commit"] },
  { name: "review", words: /\b(reviewers?|in review|review comments?)\b/i, kinds: ["review-comment", "pull-request"] },
  { name: "report", words: /\b(reported|bug report)\b/i, kinds: ["issue", "pull-request"] },
];

export function claimTypeError(text: string, citedKinds: EvidenceKind[], names: string[] = []): string | null {
  let own = text.replace(/[“"][^”"]*[”"]/g, " ");
  // People's names and logins ("code-reviewer") are not claims.
  for (const n of names) if (n.trim().length > 1) own = own.split(n).join(" ");
  for (const c of CLAIMS) if (c.words.test(own) && !citedKinds.some((k) => c.kinds.includes(k))) return c.name;
  return null;
}

/**
 * Enforce the citation rules in .kiro/steering/citations.md (Req 5.1–5.4, rules 9–10).
 * - sentences need at least one citation that exists in the bundle
 * - unknown citation ids are stripped, duplicates removed
 * - quotes must appear in one of the cited evidence texts
 * - claims of authorship, review or a report need a source of that kind
 * - at most MAX_SENTENCES sentences of at most MAX_SENTENCE_CHARS characters
 * - nothing left → silent
 * Idempotent: verifyAnswer(verified, ev) returns the same sentences and silence.
 */
export function verifyAnswer(raw: RawAnswer, evidence: Evidence[]): VerifiedAnswer {
  const byId = new Map(evidence.map((e) => [e.id, e]));
  const names = [...new Set(evidence.map((e) => e.author))].sort((a, b) => b.length - a.length);
  const sentences: AnswerSentence[] = [];
  let removed = 0;

  for (const s of raw.sentences) {
    const text = typeof s.text === "string" ? s.text.trim() : "";
    const cites = [...new Set((s.cites ?? []).filter((c) => byId.has(c)))];
    if (!text || cites.length === 0 || text.length > MAX_SENTENCE_CHARS || sentences.length >= MAX_SENTENCES) {
      removed++;
      continue;
    }
    const sources = cites.map((c) => norm(byId.get(c)!.text + " " + (byId.get(c)!.title ?? "")));
    const quotesOk = quotesIn(text).every((q) => sources.some((src) => src.includes(norm(q))));
    if (!quotesOk || claimTypeError(text, cites.map((c) => byId.get(c)!.kind), names)) {
      removed++;
      continue;
    }
    const kept: AnswerSentence = { text, cites };
    if (s.kind === "interpretation") kept.kind = "interpretation";
    sentences.push(kept);
  }

  return { silent: sentences.length === 0, sentences, removed };
}
