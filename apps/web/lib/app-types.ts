import type { DemoAnswer } from "@/lib/demo";

export type View = "explain" | "change" | "risk" | "people";

export interface RepoInfo {
  owner: string;
  repo: string;
  files: string[];
  head: { sha: string; date: string };
}

export interface ExplainResult extends DemoAnswer {
  rateLimited?: boolean;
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
}

export interface RiskData {
  headDate: string;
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
}

export interface ChangeReportData {
  number: number;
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
