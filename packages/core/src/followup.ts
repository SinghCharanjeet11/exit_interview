/**
 * Follow-up spec (.kiro/specs/follow-up): a short conversation about the same lines, bound to
 * their history. Four suggested follow-ups are answered from git and GitHub by fixed rules,
 * without a model. Free questions use the model when one is configured, and fall back to quoting
 * the passages that share words with the question. Every reply goes through verifyAnswer.
 */
import { buildEvidence } from "./evidence";
import type { GitHubClient } from "./github";
import { chatJson, type LlmConfig } from "./llm";
import { buildFollowUpPrompt, capEvidence } from "./prompt";
import { redactSecrets } from "./redact";
import { EVIDENCE_VERB, evidenceHeadline, evidenceRefLabel, historyMonth, quoteIfSafe, readIgnoreList, TRACE_MAX_COMMITS } from "./seance";
import { traceLine } from "./trace";
import type { Evidence, LineTrace, RawAnswer, TracedCommit, VerifiedAnswer } from "./types";
import { parseRawAnswer, verifyAnswer } from "./verify";

export const FOLLOW_UP_INTENTS = ["discussion", "before", "reviews", "earlier", "question"] as const;
export type FollowUpIntent = (typeof FOLLOW_UP_INTENTS)[number];
export type SuggestedFollowUp = Exclude<FollowUpIntent, "question">;

/** Req 4.1: follow-ups per selection. The server refuses longer conversations. */
export const MAX_FOLLOW_UPS = 5;

/** Req 1.1: the suggested follow-ups, in the order they are offered. */
export const FOLLOW_UP_LABEL: Record<SuggestedFollowUp, string> = {
  discussion: "Show the whole discussion",
  before: "What did the code look like before?",
  reviews: "Who reviewed it?",
  earlier: "What happened before that?",
};

/** Req 3.1: follow-ups read more of the same history than the first answer. */
export const DEEP_EVIDENCE = { maxCommits: 8, maxCommentsPerThread: 20, maxTextChars: 4000 } as const;

const MAX_REPLY_SENTENCES = 8;

export interface FollowUpInput {
  repoDir: string;
  file: string;
  line: number;
  endLine?: number;
  rev?: string;
  gh?: GitHubClient | null;
  llm?: LlmConfig | null;
  intent: FollowUpIntent;
  /** Required for "question". */
  question?: string;
  /** Earlier questions in this conversation, oldest first (Req 2.4: questions only). */
  earlier?: string[];
  extraIgnore?: Iterable<string>;
}

export interface FollowUpResult {
  intent: FollowUpIntent;
  /** What was asked: the suggestion's label or the user's question. */
  asked: string;
  answer: VerifiedAnswer;
  /** Only the sources this reply cites, with ids that match the first answer's. */
  evidence: Evidence[];
  /** Ids cited here that the first answer didn't have. */
  newIds: string[];
  mode: "model" | "extractive";
  /** The reply quotes passages that share words with the question, not an answer to it. */
  related: boolean;
  /** Req 1.3: a fixed sentence when history has nothing for this follow-up. */
  note: string | null;
  rateLimited: boolean;
}

const idNumber = (id: string) => Number(id.replace(/^E/, "")) || 0;

/**
 * Req 3.2: items the first answer showed keep their ids; new items continue the numbering.
 * Matching is by kind and URL, which are unique per commit, issue, pull request and comment.
 */
export function stableIds(first: Evidence[], deep: Evidence[]): Evidence[] {
  const key = (e: Evidence) => `${e.kind}|${e.url}`;
  const known = new Map(first.map((e) => [key(e), e.id]));
  const taken = new Set<string>();
  let next = Math.max(0, ...first.map((e) => idNumber(e.id)));
  return deep.map((e) => {
    let id = known.get(key(e));
    if (!id || taken.has(id)) id = `E${++next}`;
    taken.add(id);
    return { ...e, id };
  });
}

/* ---------------- passages ---------------- */

/** A verbatim piece of one line of text that can be quoted: no quote marks, at most `max` characters. */
function passageOf(text: string, max = 240): string | null {
  for (const raw of text.split("\n")) {
    const line = raw.replace(/^[-+*>#\s]+/, "").trim();
    if (line.length < 8 || /["“”]/.test(line)) continue;
    if (line.length <= max) return line;
    const cut = line.slice(0, max);
    const at = cut.lastIndexOf(" ");
    return at > 40 ? cut.slice(0, at) : cut;
  }
  return null;
}

const ending = (s: string) => s.replace(/([.?!])"\.$/, '$1"');

function saidBy(e: Evidence, passage: string): string {
  const when = historyMonth(e.date);
  const q = quoteIfSafe(passage);
  if (!q) return "";
  const text =
    e.kind === "pull-request"
      ? `In ${when}, ${e.author} opened ${evidenceRefLabel(e)}: ${q}.`
      : e.kind === "issue"
        ? `In ${when}, ${e.author} reported ${evidenceRefLabel(e)}: ${q}.`
        : `In ${when}, ${e.author} ${EVIDENCE_VERB[e.kind]}: ${q}.`;
  return ending(text);
}

/* ---------------- the four suggested follow-ups ---------------- */

/** Release notes and thank-yous: true, but rarely what a confused reader needs. */
const lowSignal = (e: Evidence) =>
  (e.kind === "comment" || e.kind === "review-comment") &&
  /\b(on npm|published|shipped|released|thanks|thank you|lgtm)\b/i.test(e.text) &&
  !/\b(because|why|bug|break|fail|expect|instead|should)\b|\?/i.test(e.text);

function discussion(first: Set<string>, deep: Evidence[], focusSha?: string): { raw: RawAnswer; note: string | null } {
  const talk = deep.filter((e) => e.kind !== "commit");
  if (!talk.length) return { raw: { sentences: [] }, note: "No issue, pull request or discussion is linked to the commits that wrote these lines." };
  // The discussion behind the commit that last changed the lines comes first, then older
  // history; within each, what the first answer didn't show, then date order. Thank-yous last.
  const rank = (e: Evidence) => (focusSha && e.via === focusSha ? 0 : 4) + (first.has(e.id) ? 1 : 0) + (lowSignal(e) ? 8 : 0);
  const ordered = [...talk].sort((a, b) => rank(a) - rank(b) || a.date.localeCompare(b.date));
  const sentences: RawAnswer["sentences"] = [];
  for (const e of ordered) {
    if (sentences.length >= MAX_REPLY_SENTENCES) break;
    const p = passageOf(e.kind === "issue" || e.kind === "pull-request" ? `${evidenceHeadline(e)}\n${e.text}` : e.text);
    const text = p ? saidBy(e, p) : "";
    if (text) sentences.push({ text, cites: [e.id] });
  }
  return { raw: { sentences }, note: sentences.length ? null : "The linked discussion has no passage that can be quoted word for word." };
}

/** Up to three changed lines, quoted when they can be, otherwise shown as code. */
function codeLines(lines: string[], source: string): string {
  // Code can hold secrets: redact before showing, exactly as the evidence text was.
  // Only lines the cited commit's text really contains, shown as code (Req 1.2).
  const src = source.toLowerCase().replace(/\s+/g, " ");
  const shown = lines
    .map((l) => redactSecrets(l).trim())
    .filter((l) => l.length > 0 && src.includes(l.toLowerCase().replace(/\s+/g, " ")))
    .slice(0, 2);
  return shown.map((l) => `\`${l.replace(/`/g, "'")}\``).join(" and ");
}

function before(trace: LineTrace, deep: Evidence[]): { raw: RawAnswer; note: string | null } {
  const sentences: RawAnswer["sentences"] = [];
  for (const c of trace.meaningful.slice(0, 3)) {
    const e = deep.find((x) => x.kind === "commit" && x.via === c.sha);
    if (!e) continue;
    const when = historyMonth(c.date);
    const was = codeLines(c.change.removed, e.text);
    const now = codeLines(c.change.added, e.text);
    const short = c.sha.slice(0, 7);
    const text = !was
      ? `These lines didn't exist before commit ${short} (${when}), which brought in ${now || "them"}.`
      : `Before commit ${short} (${when}), the code read ${was}${now ? `; that commit changed it to ${now}` : " and the commit took it out"}.`;
    sentences.push({ text, cites: [e.id] });
  }
  return {
    raw: { sentences },
    note: sentences.length ? null : "No commit in the available history changed these lines with intent, so there is no earlier version to show.",
  };
}

function reviews(deep: Evidence[]): { raw: RawAnswer; note: string | null } {
  const said = deep.filter((e) => e.kind === "review-comment");
  if (!said.length) {
    const prs = deep.filter((e) => e.kind === "pull-request").map(evidenceRefLabel);
    return {
      raw: { sentences: [] },
      note: prs.length
        ? `No review comments were recorded on ${prs.join(" or ")}. An approval without comments isn't shown in the history we read.`
        : "No pull request or review is linked to the commits that wrote these lines.",
    };
  }
  const sentences: RawAnswer["sentences"] = [];
  for (const e of [...said].sort((a, b) => a.date.localeCompare(b.date))) {
    if (sentences.length >= MAX_REPLY_SENTENCES) break;
    const p = passageOf(e.text);
    const text = p ? saidBy(e, p) : "";
    if (text) sentences.push({ text, cites: [e.id] });
  }
  return { raw: { sentences }, note: sentences.length ? null : "The review comments have no passage that can be quoted word for word." };
}

function earlier(trace: LineTrace, deep: Evidence[]): { raw: RawAnswer; note: string | null } {
  const older: TracedCommit[] = trace.meaningful.slice(1);
  if (!older.length) {
    return { raw: { sentences: [] }, note: "Nothing earlier: the commit in the first answer is the only one that changed these lines with intent." };
  }
  const sentences: RawAnswer["sentences"] = [];
  for (const c of older) {
    if (sentences.length >= MAX_REPLY_SENTENCES) break;
    const e = deep.find((x) => x.kind === "commit" && x.via === c.sha);
    if (!e) continue;
    const subject = quoteIfSafe(evidenceHeadline(e));
    const first = c === trace.origin;
    sentences.push({
      text: ending(`In ${historyMonth(c.date)}, ${c.authorName} ${first ? "first wrote these lines" : "changed these lines"}${subject ? ` in a commit titled ${subject}` : ""}.`),
      cites: [e.id],
    });
    const linked = deep.find((x) => (x.kind === "issue" || x.kind === "pull-request") && x.via === c.sha);
    const title = linked ? quoteIfSafe(evidenceHeadline(linked)) : null;
    if (linked && title && sentences.length < MAX_REPLY_SENTENCES) {
      sentences.push({ text: ending(`That change was linked to ${evidenceRefLabel(linked)}: ${title}.`), cites: [linked.id] });
    }
  }
  return { raw: { sentences }, note: sentences.length ? null : "The earlier commits couldn't be read." };
}

/* ---------------- free questions ---------------- */

const STOP = new Set(
  "the and for are was were why what how who when where which this that these those with from into does did done not can could would should will has have had its it's they them their there then than but you your about just like code line lines file here been being any some more most also only very".split(
    " ",
  ),
);

/** Lower-case content words of three or more letters. */
export function contentWords(text: string): string[] {
  return [...new Set((text.toLowerCase().match(/[a-z0-9][a-z0-9_-]{2,}/g) ?? []).filter((w) => !STOP.has(w)))];
}

/**
 * Req 2.3: without a model, quote the passages that share the most words with the question.
 * Each is verbatim and cited; the reply is labelled as related passages, not as an answer.
 */
export function relatedPassages(question: string, evidence: Evidence[], max = 3): RawAnswer {
  const words = contentWords(question);
  if (!words.length) return { sentences: [] };
  const need = Math.min(2, words.length);
  const scored: { e: Evidence; passage: string; score: number }[] = [];
  for (const e of evidence) {
    const pieces = `${e.title ?? ""}\n${e.text}`.split(/\n+|(?<=[.!?])\s+/);
    for (let i = 0; i < pieces.length; i++) {
      // A matching question is usually followed by its answer: keep the two together.
      const piece = /\?\s*$/.test(pieces[i]!) && pieces[i + 1] ? `${pieces[i]} ${pieces[i + 1]}` : pieces[i]!;
      const p = passageOf(piece, 280);
      if (!p) continue;
      const lower = p.toLowerCase();
      const score = words.filter((w) => new RegExp(`\\b${w.replace(/[-]/g, "\\-")}`, "i").test(lower)).length;
      if (score >= need) scored.push({ e, passage: p, score });
    }
  }
  scored.sort((a, b) => b.score - a.score || a.e.date.localeCompare(b.e.date));
  const sentences: RawAnswer["sentences"] = [];
  const seen = new Set<string>();
  for (const s of scored) {
    if (sentences.length >= max) break;
    if (seen.has(s.passage)) continue;
    const text = saidBy(s.e, s.passage);
    if (!text) continue;
    sentences.push({ text, cites: [s.e.id] });
    seen.add(s.passage);
  }
  return { sentences };
}

/* ---------------- the follow-up ---------------- */

export async function askFollowUp(input: FollowUpInput): Promise<FollowUpResult> {
  const intent = input.intent;
  if (!FOLLOW_UP_INTENTS.includes(intent)) throw new Error("Unknown follow-up.");
  const question = intent === "question" ? (input.question ?? "").trim() : "";
  if (intent === "question" && !question) throw new Error("Ask a question.");
  if ((input.earlier?.length ?? 0) >= MAX_FOLLOW_UPS) throw new Error(`A conversation can have at most ${MAX_FOLLOW_UPS} follow-ups. Pick the line again to start a new one.`);

  const trace = await traceLine(input.repoDir, input.file, input.line, { rev: input.rev, endLine: input.endLine, maxCommits: TRACE_MAX_COMMITS });
  const ignore = await readIgnoreList(input.repoDir, input.rev);
  for (const x of input.extraIgnore ?? []) if (x.trim()) ignore.add(x.trim().toLowerCase());
  const gh = input.gh ?? null;

  // The first answer's sources, then the wider set renumbered to match them (Req 3.1, 3.2).
  const first = await buildEvidence(trace, gh, { ignore });
  const deep = stableIds(first, await buildEvidence(trace, gh, { ignore, ...DEEP_EVIDENCE }));
  const firstIds = new Set(first.map((e) => e.id));

  let raw: RawAnswer = { sentences: [] };
  let note: string | null = null;
  let mode: FollowUpResult["mode"] = "extractive";
  let related = false;
  let checkedAgainst = deep;

  if (intent === "discussion") ({ raw, note } = discussion(firstIds, deep, trace.latest?.sha));
  else if (intent === "before") ({ raw, note } = before(trace, deep));
  else if (intent === "reviews") ({ raw, note } = reviews(deep));
  else if (intent === "earlier") ({ raw, note } = earlier(trace, deep));
  else {
    if (input.llm && deep.length) {
      try {
        const sent = capEvidence(deep);
        const messages = buildFollowUpPrompt({
          question,
          earlier: input.earlier,
          trace,
          evidence: sent,
          authorName: trace.latest?.authorName ?? "an unknown contributor",
        });
        raw = parseRawAnswer(await chatJson(input.llm, messages));
        checkedAgainst = sent;
        mode = "model";
      } catch {
        raw = { sentences: [] };
      }
    }
    // Nothing usable from the model, or no model: related passages, clearly labelled.
    if (!verifyAnswer(raw, checkedAgainst).sentences.length) {
      raw = relatedPassages(question, deep);
      checkedAgainst = deep;
      mode = "extractive";
      related = raw.sentences.length > 0;
      if (!related) note = "Nothing in the history of these lines answers this. The person who knows the code today is the best one to ask.";
    }
  }

  const answer = verifyAnswer(raw, checkedAgainst);
  if (answer.silent && !note) note = "History doesn't say.";
  const cited = new Set(answer.sentences.flatMap((s) => s.cites));
  const evidence = deep.filter((e) => cited.has(e.id));
  return {
    intent,
    asked: intent === "question" ? question : FOLLOW_UP_LABEL[intent],
    answer,
    evidence,
    newIds: evidence.filter((e) => !firstIds.has(e.id)).map((e) => e.id),
    mode,
    related,
    note,
    rateLimited: gh?.rateLimited ?? false,
  };
}
