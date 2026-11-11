import type { CommitInfo, LineChange, NoiseReason } from "./types";

const SUBJECT_RULES: { reason: NoiseReason; pattern: RegExp }[] = [
  { reason: "formatting", pattern: /\b(format(ting|ted)?|prettier|black|gofmt|rustfmt|clang-format|lint(ing)?|eslint|reformat|style:|code style|whitespace|indent(ation)?)\b/i },
  { reason: "rename-or-move", pattern: /\b(rename[sd]?|move[sd]?|moving|relocate[sd]?|reorgani[sz]e[sd]?|restructure[sd]?)\b/i },
  { reason: "dependency-bump", pattern: /\b(bump(s|ed)?|upgrade[sd]? deps?|update[sd]? dependenc(y|ies)|chore\(deps\)|renovate|dependabot)\b/i },
  { reason: "typo", pattern: /\b(typo|spelling|misspell(ing|ed)?)\b/i },
];

/** Collapse all whitespace so that formatting-only edits compare equal. */
export function normalizeWhitespace(lines: string[]): string {
  return lines.join("\n").replace(/\s+/g, "");
}

/** Identifier/number/string tokens, used to tell whether intent changed. */
export function tokens(lines: string[]): string[] {
  return lines.join("\n").match(/[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|"[^"]*"|'[^']*'|`[^`]*`|[^\sA-Za-z0-9_$]/g) ?? [];
}

function sameTokens(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export interface Classification {
  noise: boolean;
  reason: NoiseReason | null;
}

/**
 * Decide whether a commit's change to the traced line carried intent.
 * Pure function: property-tested in noise.prop.test.ts.
 */
export function classifyCommit(commit: Pick<CommitInfo, "parents" | "subject">, change: LineChange): Classification {
  if (commit.parents.length > 1) return { noise: true, reason: "merge" };

  const isCreation = change.removed.length === 0 && change.added.length > 0;
  if (!isCreation && normalizeWhitespace(change.removed) === normalizeWhitespace(change.added)) {
    return { noise: true, reason: "whitespace-only" };
  }

  // Subject patterns only count when the line's tokens did not really change,
  // e.g. a "rename" commit that only reorders punctuation. A real token change
  // always carries intent, whatever the subject says.
  if (!isCreation && sameTokens(tokens(change.removed).filter(isWord), tokens(change.added).filter(isWord))) {
    for (const rule of SUBJECT_RULES) {
      if (rule.pattern.test(commit.subject)) return { noise: true, reason: rule.reason };
    }
  }
  return { noise: false, reason: null };
}

function isWord(t: string): boolean {
  return /[A-Za-z0-9_$"'`]/.test(t);
}
