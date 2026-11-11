import { buildEvidence } from "./evidence";
import { runGit } from "./git";
import type { GitHubClient } from "./github";
import { chatJson, type LlmConfig } from "./llm";
import { buildSeancePrompt } from "./prompt";
import { traceLine } from "./trace";
import type { Evidence, LineTrace, RawAnswer, VerifiedAnswer } from "./types";
import { parseRawAnswer, verifyAnswer } from "./verify";

export interface AskGhostInput {
  repoDir: string;
  file: string;
  line: number;
  question?: string;
  gh?: GitHubClient | null;
  llm?: LlmConfig | null;
  rev?: string;
}

export interface SeanceResult {
  ghost: { name: string; email: string; lastSeen: string } | null;
  trace: LineTrace;
  evidence: Evidence[];
  answer: VerifiedAnswer;
  mode: "model" | "extractive";
}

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
  comment: "wrote in the discussion",
  "review-comment": "asked in review",
};

/** Offline answer built only from evidence titles (Req 3.2). Every sentence is cited. */
export function extractiveAnswer(evidence: Evidence[]): RawAnswer {
  const ordered = [...evidence].sort((a, b) => {
    const rank = (e: Evidence) => (e.kind === "issue" ? 0 : e.kind === "pull-request" ? 1 : e.kind === "review-comment" ? 2 : e.kind === "commit" ? 3 : 4);
    return rank(a) - rank(b);
  });
  return {
    sentences: ordered.slice(0, 4).map((e) => {
      const firstLine = (e.title ?? e.text).split("\n")[0]!.slice(0, 140);
      return { text: `On ${e.date.slice(0, 10)}, ${e.author} ${KIND_LABEL[e.kind]}: "${firstLine}".`, cites: [e.id] };
    }),
  };
}

/** Requirement 3.1: trace → evidence → model → verify. */
export async function askGhost(input: AskGhostInput): Promise<SeanceResult> {
  const trace = await traceLine(input.repoDir, input.file, input.line, { rev: input.rev });
  const ignore = await readIgnoreList(input.repoDir, input.rev);
  const evidence = await buildEvidence(trace, input.gh ?? null, { ignore });

  const speaker = trace.latest;
  const ghost =
    speaker && !ignore.has(speaker.authorName.toLowerCase()) && !ignore.has(speaker.authorEmail.toLowerCase())
      ? { name: speaker.authorName, email: speaker.authorEmail, lastSeen: speaker.date }
      : null;

  let raw: RawAnswer;
  let mode: SeanceResult["mode"] = "extractive";
  if (input.llm && evidence.length > 0) {
    try {
      const messages = buildSeancePrompt({
        question: input.question?.trim() || DEFAULT_QUESTION,
        trace,
        evidence,
        ghostName: ghost?.name ?? "an unknown contributor",
      });
      raw = parseRawAnswer(await chatJson(input.llm, messages));
      mode = "model";
    } catch {
      raw = extractiveAnswer(evidence);
    }
  } else {
    raw = extractiveAnswer(evidence);
  }

  return { ghost, trace, evidence, answer: verifyAnswer(raw, evidence), mode };
}
