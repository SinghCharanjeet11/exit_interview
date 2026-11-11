import type { AnswerSentence, Evidence, RawAnswer, VerifiedAnswer } from "./types";

export const SILENT_TEXT = "The spirits are silent. No commit, review or issue explains this line.";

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
      const { text: t, cites } = s as { text?: unknown; cites?: unknown };
      if (typeof t !== "string") continue;
      sentences.push({ text: t, cites: Array.isArray(cites) ? cites.filter((c): c is string => typeof c === "string") : [] });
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
 * Enforce the citation rules in .kiro/steering/citations.md (Req 5.1–5.4).
 * - sentences need at least one citation that exists in the bundle
 * - unknown citation ids are stripped, duplicates removed
 * - quotes must appear in one of the cited evidence texts
 * - nothing left → silent
 * Idempotent: verifyAnswer(verified, ev) returns the same sentences and silence.
 */
export function verifyAnswer(raw: RawAnswer, evidence: Evidence[]): VerifiedAnswer {
  const byId = new Map(evidence.map((e) => [e.id, e]));
  const sentences: AnswerSentence[] = [];
  let removed = 0;

  for (const s of raw.sentences) {
    const text = typeof s.text === "string" ? s.text.trim() : "";
    const cites = [...new Set((s.cites ?? []).filter((c) => byId.has(c)))];
    if (!text || cites.length === 0) {
      removed++;
      continue;
    }
    const sources = cites.map((c) => norm(byId.get(c)!.text + " " + (byId.get(c)!.title ?? "")));
    const quotesOk = quotesIn(text).every((q) => sources.some((src) => src.includes(norm(q))));
    if (!quotesOk) {
      removed++;
      continue;
    }
    sentences.push({ text, cites });
  }

  return { silent: sentences.length === 0, sentences, removed };
}
