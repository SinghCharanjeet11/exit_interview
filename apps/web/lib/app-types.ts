import type { DemoAnswer } from "@/lib/demo";

export type View = "explain" | "change" | "risk" | "people";

export interface RepoInfo {
  owner: string;
  repo: string;
  files: string[];
  head: { sha: string; date: string };
}

export type EvidenceQuality = "strong" | "partial" | "weak" | "unavailable";
export type Priority = "high" | "medium" | "low";

export const EVIDENCE_LABEL: Record<EvidenceQuality, string> = {
  strong: "Strong evidence",
  partial: "Partial evidence",
  weak: "Weak evidence",
  unavailable: "Evidence unavailable",
};
export const PRIORITY_LABEL: Record<Priority, string> = { high: "High priority", medium: "Medium priority", low: "Low priority" };

/** How well history supports an answer (evidence-trust spec, Req 1–2). */
export interface AnswerAssessment {
  quality: EvidenceQuality;
  reason: string;
  unknowns: string[];
  unchangedSince: string | null;
}

export interface ExplainResult extends DemoAnswer {
  rateLimited?: boolean;
  endLine?: number;
  assessment?: AnswerAssessment;
}

export interface Contributor {
  name: string;
  firstCommit: string;
  lastCommit: string;
  commits: number;
  linesAdded: number;
  departed: boolean;
  topFiles: { file: string; linesAdded?: number }[];
}

export interface FileAtRisk {
  file: string;
  departedShare: number;
  busFactor: number;
  authors: { name: string; share: number; departed: boolean }[];
  /** Active author with the largest share: a candidate reviewer, not a confirmed expert. */
  candidate?: { name: string; share: number } | null;
}

/** The history every ownership number came from (handover spec, Req 1.2). */
export interface DataWindow {
  from: string;
  to: string;
  commits: number;
  inactiveAfterDays: number;
}

export interface RiskData {
  headDate: string;
  window?: DataWindow;
  ghosts: Contributor[];
  hauntedFiles: FileAtRisk[];
}

/** One stage of opening a repository, as streamed by /api/repo?stream=1. */
export interface OpenStages {
  check: "todo" | "active" | "done";
  sizeKb: number | null;
  clone: "todo" | "active" | "done";
  cached: boolean;
  files: "todo" | "active" | "done";
  count: number | null;
}

export const NOISE_LABEL: Record<string, string> = {
  formatting: "formatting only",
  "whitespace-only": "whitespace only",
  merge: "merge commit",
  "rename-or-move": "file renamed or moved",
  "dependency-bump": "dependency bump",
  typo: "typo fix",
};

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

export function initials(name: string) {
  const parts = name.replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")).toUpperCase();
}

export function formatSize(kb: number | null) {
  if (kb == null) return null;
  return kb >= 1024 ? `${(kb / 1024).toFixed(kb >= 10240 ? 0 : 1)} MB` : `${kb} KB`;
}

/** Change check, as returned by /api/check (mirrors ChangeReport in packages/core/src/change.ts). */
export interface ChangeFindingData {
  commit: { sha: string; author: string; date: string; subject: string; body: string; url: string };
  locations: { file: string; lines: number[]; text: string[]; replaced: boolean; area: "code" | "test" | "config" | "docs" }[];
  refs: { number: number; kind: "issue" | "pull-request" | "unknown"; title?: string; url: string; closing: boolean }[];
  documented: boolean;
  area: "code" | "test" | "config" | "docs";
  headline: string;
  priority: Priority;
  priorityReason: string;
  evidence: EvidenceQuality;
  evidenceReason: string;
  signals: { type: string; label: string; detail: string; urls: string[] }[];
  unknowns: string[];
  actions: string[];
}

export interface ChangeCoverage {
  files: number;
  skipped: { limit: number; tooLarge: number; traceFailed: number };
  ignored: { trivial: number; generated: number };
  historyLimited: boolean;
}

export interface ChangeReportData {
  /** Set for a pull request check. */
  number?: number;
  /** Set for a compare check: "base...head". */
  compare?: string;
  coverage?: ChangeCoverage;
  policy?: string;
  base: string;
  head: string;
  checkedLines: number;
  skippedLines: number;
  ignoredLines: number;
  findings: ChangeFindingData[];
  quiet: number;
}

export interface PullSummary {
  number: number;
  title: string;
  author: string;
  state: "open" | "closed" | "merged";
  updated: string;
}

/** Follow-up spec: one reply from POST /api/followup. */
export type FollowUpIntent = "discussion" | "before" | "reviews" | "earlier" | "question";
export interface FollowUpData {
  intent: FollowUpIntent;
  asked: string;
  mode: "model" | "extractive";
  related: boolean;
  note: string | null;
  newIds: string[];
  answer: ExplainResult["answer"];
  evidence: ExplainResult["evidence"];
  rateLimited?: boolean;
}
