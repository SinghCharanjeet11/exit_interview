import raw from "@/data/demo.json";

export interface DemoEvidence {
  id: string;
  kind: "commit" | "pull-request" | "review-comment" | "comment" | "issue";
  author: string;
  date: string;
  url: string;
  title?: string;
  text: string;
  via?: string;
  /** Why this source is in the answer (evidence-trust spec, Req 3). */
  relation?: string;
  basis?: string;
}

export interface DemoAnswer {
  line: number;
  ghost: { name: string; lastSeen: string } | null;
  mode: "model" | "extractive";
  answer: { silent: boolean; removed: number; sentences: { text: string; cites: string[]; kind?: "interpretation" }[] };
  evidence: DemoEvidence[];
  history: { sha: string; author: string; date: string; subject: string; noise: boolean; noiseReason: string | null }[];
}

export interface DemoData {
  repo: string;
  file: string;
  recordedAt: string;
  source: string[];
  answers: DemoAnswer[];
  versions: { sha: string; date: string; author: string; subject: string; lines: string[] }[];
  ghosts: {
    name: string;
    firstCommit: string;
    lastCommit: string;
    commits: number;
    linesAdded: number;
    departed: boolean;
    topFiles: { file: string; linesAdded: number }[];
  }[];
  hauntedFiles: { file: string; lines: number; departedShare: number; busFactor: number; authors: { name: string; share: number; departed: boolean }[] }[];
}

/** Real answers recorded from a public repository by scripts/build-demo-data.ts. */
export const demo = raw as unknown as DemoData;

export function answerFor(line: number) {
  return demo.answers.find((s) => s.line === line) ?? null;
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function monthYear(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
}

export const KIND_LABEL: Record<DemoEvidence["kind"], string> = {
  commit: "Commit",
  "pull-request": "Pull request",
  "review-comment": "Review",
  comment: "Comment",
  issue: "Issue",
};
