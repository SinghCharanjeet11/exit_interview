export interface CommitInfo {
  sha: string;
  parents: string[];
  authorName: string;
  authorEmail: string;
  /** ISO 8601 author date */
  date: string;
  subject: string;
  body: string;
}

/** How one commit changed the traced line range. */
export interface LineChange {
  /** Lines removed from the range by this commit. */
  removed: string[];
  /** Lines added to the range by this commit. */
  added: string[];
}

export interface TracedCommit extends CommitInfo {
  change: LineChange;
  noise: boolean;
  noiseReason: NoiseReason | null;
}

export type NoiseReason =
  | "merge"
  | "whitespace-only"
  | "formatting"
  | "rename-or-move"
  | "dependency-bump"
  | "typo";

export interface LineTrace {
  file: string;
  line: number;
  /** Last line of a traced range; equals `line` for a single line. */
  endLine?: number;
  /** Current text of the traced line. */
  text: string;
  /** All commits that touched the line, newest first. */
  history: TracedCommit[];
  /** Commits with intent, newest first. Never empty when history is non-empty. */
  meaningful: TracedCommit[];
  origin: TracedCommit | null;
  latest: TracedCommit | null;
}

export type EvidenceKind = "commit" | "pull-request" | "review-comment" | "comment" | "issue";

export interface Evidence {
  /** E1, E2, ... */
  id: string;
  kind: EvidenceKind;
  author: string;
  date: string;
  url: string;
  title?: string;
  text: string;
  /** SHA of the traced commit this item was reached from. */
  via?: string;
  /** Evidence trust spec, Req 3.1: how this item relates to the line, and how the link was made. */
  relation?: EvidenceRelation;
  basis?: string;
}

export type EvidenceRelation = "introduced" | "modified" | "discussed" | "reviewed" | "referenced";

export interface AnswerSentence {
  text: string;
  cites: string[];
  /** A model sentence that goes beyond what the sources literally say (citations rule 10). */
  kind?: "interpretation";
}

export interface RawAnswer {
  sentences: AnswerSentence[];
}

export interface VerifiedAnswer {
  silent: boolean;
  sentences: AnswerSentence[];
  /** Number of sentences removed because they had no valid citation. */
  removed: number;
}

export interface Ghost {
  name: string;
  email: string;
  firstCommit: string;
  lastCommit: string;
  commits: number;
  linesAdded: number;
  departed: boolean;
  topFiles: { file: string; linesAdded: number }[];
}

export interface HauntedFile {
  file: string;
  /** Share (0..1) of added lines written by departed contributors. */
  departedShare: number;
  /** Fewest authors whose combined lines exceed half the file's added lines. */
  busFactor: number;
  authors: { name: string; share: number; departed: boolean }[];
  /** The active author who wrote the largest share of the file: a candidate reviewer, not a confirmed expert. */
  candidate: { name: string; share: number } | null;
}

export class TraceError extends Error {
  constructor(
    public readonly code: "PATH_OUTSIDE_REPO" | "LINE_OUT_OF_RANGE" | "FILE_NOT_FOUND" | "GIT_FAILED",
    message: string,
  ) {
    super(message);
    this.name = "TraceError";
  }
}
