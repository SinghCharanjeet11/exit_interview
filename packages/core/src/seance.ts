import { buildEvidence } from "./evidence";
import { runGit } from "./git";
import type { GitHubClient } from "./github";
import { chatJson, type LlmConfig } from "./llm";
import { assessAnswer, type AnswerAssessment } from "./assess";
import { isShallow } from "./change";
import { buildSeancePrompt, capEvidence } from "./prompt";
import { traceLine } from "./trace";
import type { Evidence, LineTrace, RawAnswer, VerifiedAnswer } from "./types";
import { parseRawAnswer, verifyAnswer } from "./verify";

export interface AskGhostInput {
  repoDir: string;
  file: string;
  line: number;
  /** Explain the range line..endLine instead of one line. */
  endLine?: number;
  question?: string;
  gh?: GitHubClient | null;
  llm?: LlmConfig | null;
  rev?: string;
  /** Names, emails or logins excluded by the operator, on top of the repository's own `.exitinterview-ignore`. */
  extraIgnore?: Iterable<string>;
}

export interface SeanceResult {
  ghost: { name: string; email: string; lastSeen: string } | null;
  trace: LineTrace;
  evidence: Evidence[];
  answer: VerifiedAnswer;
  mode: "model" | "extractive";
  /** Evidence trust spec: quality label, reason and what the history can't tell. */
  assessment: AnswerAssessment;
}

/** Commits followed back per line or range. */
export const TRACE_MAX_COMMITS = 50;

export const DEFAULT_QUESTION = "Why is this line written this way?";

/** Read `.exitinterview-ignore`: one name, email or GitHub login per line (Req 3.4). */
export async function readIgnoreList(repoDir: string, rev = "HEAD"): Promise<Set<string>> {
  try {
    const text = await runGit(repoDir, ["show", `${rev}:.exitinterview-ignore`]);
    return new Set(
      text
        .split("\n")
        .map((l) => l.replace(/#.*/, "").trim().toLowerCase())
        .filter(Boolean),
    );
  } catch {
    return new Set();
  }
}

const KIND_LABEL: Record<Evidence["kind"], string> = {
  commit: "committed",
  "pull-request": "opened",
  issue: "reported",
  comment: "said in the discussion",
  "review-comment": "asked in review",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthYear = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

/** The first non-empty line of an item's title (or text), without a "PR #12:" style prefix. */
function headline(e: Evidence, preferText = false): string {
  const raw = preferText ? e.text : (e.title ?? e.text);
  const line = raw.split("\n").find((l) => l.trim()) ?? "";
  return line.replace(/^(PR|Issue) #\d+:\s*/i, "").trim().slice(0, 160);
}

/** Quote a passage only when it can be quoted safely: verbatim, long enough, no quote marks inside. */
function quoted(passage: string): string | null {
  if (passage.length < 8 || /["“”]/.test(passage)) return null;
  return `"${passage}"`;
}

/** "issue #73" or "pull request #66" from a GitHub URL, else a plain noun. */
function refLabel(e: Evidence): string {
  const n = e.url.match(/\/(?:issues|pull)\/(\d+)/)?.[1];
  if (e.kind === "issue") return n ? `issue #${n}` : "an issue";
  if (e.kind === "pull-request") return n ? `pull request #${n}` : "a pull request";
  return "a discussion";
}

/**
 * Offline answer built only from the evidence (Req 3.2), no model involved.
 * It leads with a plain summary — who wrote the line, when, and which issue or pull request it
 * settled — then adds the most relevant voices from the discussion. Every sentence cites its
 * sources and every quote is copied verbatim, so the verifier never has to remove anything.
 */
export function extractiveAnswer(evidence: Evidence[], focusSha?: string, range = false): RawAnswer {
  const kindRank = (e: Evidence) => (e.kind === "issue" ? 0 : e.kind === "pull-request" ? 1 : e.kind === "review-comment" ? 2 : e.kind === "commit" ? 3 : 4);
  const rank = (e: Evidence) => (focusSha && e.via === focusSha ? 0 : 10) + kindRank(e);
  const ordered = [...evidence].sort((a, b) => rank(a) - rank(b));

  const sentences: RawAnswer["sentences"] = [];
  const used = new Set<string>();

  // 1. The summary: the commit that wrote the line, and what it was answering.
  const writer = evidence.find((e) => e.kind === "commit" && (!focusSha || e.via === focusSha)) ?? null;
  const motive = ordered.find((e) => (e.kind === "issue" || e.kind === "pull-request") && (!focusSha || e.via === focusSha)) ?? null;
  if (writer) {
    const subject = quoted(headline(writer));
    const reason = motive ? quoted(headline(motive)) : null;
    const wrote = `${writer.author} ${range ? "last changed these lines" : "wrote this line"} in ${monthYear(writer.date)}`;
    if (motive && reason) {
      sentences.push({
        text: `${wrote}${subject ? ` in a commit titled ${subject}` : ""}, to settle ${refLabel(motive)}: ${reason}.`,
        cites: [writer.id, motive.id],
      });
      used.add(writer.id).add(motive.id);
    } else if (subject) {
      sentences.push({ text: `${wrote}: ${subject}.`, cites: [writer.id] });
      used.add(writer.id);
    }
  }

  // 2. The people behind it, most relevant first, in plain dated quotes. Release notes and
  // thank-yous only fill in when nothing more useful is left.
  const lowSignal = (e: Evidence) =>
    (e.kind === "comment" || e.kind === "review-comment") &&
    /\b(on npm|published|shipped|released|thanks|thank you|lgtm)\b/i.test(e.text) &&
    !/\b(because|why|bug|break|fail|expect|instead|should)\b|\?/i.test(e.text);
  // Stay with the commit that wrote the line; older history only fills in when it says little.
  const focused = (e: Evidence) => !focusSha || e.via === focusSha;
  const voices = [
    ...ordered.filter((e) => focused(e) && !lowSignal(e)),
    ...ordered.filter((e) => focused(e) && lowSignal(e)),
    ...ordered.filter((e) => !focused(e)),
  ];
  for (const e of voices) {
    if (sentences.length >= 4) break;
    if (used.has(e.id)) continue;
    if ((!focused(e) || lowSignal(e)) && sentences.length >= 2) continue;
    const isComment = e.kind === "comment" || e.kind === "review-comment";
    const said = quoted(headline(e, isComment));
    if (!said) continue;
    const when = monthYear(e.date);
    const text =
      e.kind === "pull-request"
        ? `In ${when}, ${e.author} opened ${refLabel(e)}: ${said}.`
        : e.kind === "issue"
          ? `In ${when}, ${e.author} reported ${refLabel(e)}: ${said}.`
          : `In ${when}, ${e.author} ${KIND_LABEL[e.kind]}: ${said}.`;
    sentences.push({ text, cites: [e.id] });
    used.add(e.id);
  }
  // A quote that already ends a sentence does not need another full stop after it.
  return { sentences: sentences.map((x) => ({ ...x, text: x.text.replace(/([.?!])"\.$/, '$1"') })) };
}

/** Requirement 3.1: trace → evidence → model → verify. */
export async function askGhost(input: AskGhostInput): Promise<SeanceResult> {
  const trace = await traceLine(input.repoDir, input.file, input.line, { rev: input.rev, endLine: input.endLine, maxCommits: TRACE_MAX_COMMITS });
  const ignore = await readIgnoreList(input.repoDir, input.rev);
  for (const x of input.extraIgnore ?? []) if (x.trim()) ignore.add(x.trim().toLowerCase());
  const evidence = await buildEvidence(trace, input.gh ?? null, { ignore });

  const speaker = trace.latest;
  const ghost =
    speaker && !ignore.has(speaker.authorName.toLowerCase()) && !ignore.has(speaker.authorEmail.toLowerCase())
      ? { name: speaker.authorName, email: speaker.authorEmail, lastSeen: speaker.date }
      : null;

  let raw: RawAnswer;
  let mode: SeanceResult["mode"] = "extractive";
  // The model only sees what fits; its citations are checked against exactly that list.
  let checkedAgainst: Evidence[] = evidence;
  if (input.llm && evidence.length > 0) {
    try {
      const sent = capEvidence(evidence);
      const messages = buildSeancePrompt({
        question: input.question?.trim() || DEFAULT_QUESTION,
        trace,
        evidence: sent,
        authorName: ghost?.name ?? "an unknown contributor",
      });
      raw = parseRawAnswer(await chatJson(input.llm, messages));
      mode = "model";
      checkedAgainst = sent;
    } catch {
      raw = extractiveAnswer(evidence, trace.latest?.sha, !!trace.endLine);
    }
  } else {
    raw = extractiveAnswer(evidence, trace.latest?.sha, !!trace.endLine);
  }

  let answer = verifyAnswer(raw, checkedAgainst);
  // A model reply that the verifier empties completely is worth less than the offline answer.
  if (mode === "model" && answer.silent && evidence.length > 0) {
    answer = verifyAnswer(extractiveAnswer(evidence, trace.latest?.sha, !!trace.endLine), evidence);
    mode = "extractive";
  }
  const assessment = assessAnswer({
    trace,
    evidence,
    rateLimited: input.gh?.rateLimited ?? false,
    offline: !input.gh,
    shallow: await isShallow(input.repoDir),
    maxCommits: TRACE_MAX_COMMITS,
  });
  return { ghost, trace, evidence, answer, mode, assessment };
}

/** Shared with follow-ups (followup.ts), so both phrase history the same way. */
export { headline as evidenceHeadline, quoted as quoteIfSafe, refLabel as evidenceRefLabel, monthYear as historyMonth, KIND_LABEL as EVIDENCE_VERB };
