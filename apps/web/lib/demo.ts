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
}

export interface DemoSeance {
  line: number;
  ghost: { name: string; email: string; lastSeen: string } | null;
  mode: "model" | "extractive";
  answer: { silent: boolean; removed: number; sentences: { text: string; cites: string[] }[] };
  evidence: DemoEvidence[];
  history: { sha: string; author: string; date: string; subject: string; noise: boolean; noiseReason: string | null }[];
}

export interface DemoData {
  repo: string;
  file: string;
  recordedAt: string;
  source: string[];
  seances: DemoSeance[];
  ghosts: {
    name: string;
    firstCommit: string;
    lastCommit: string;
    commits: number;
    linesAdded: number;
    departed: boolean;
    topFiles: { file: string; linesAdded: number }[];
  }[];
  hauntedFiles: { file: string; departedShare: number; busFactor: number; authors: { name: string; share: number; departed: boolean }[] }[];
}

/** Real séances recorded from a public repository by scripts/build-demo-data.ts. */
export const demo = raw as unknown as DemoData;

export function seanceFor(line: number) {
  return demo.seances.find((s) => s.line === line) ?? null;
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
