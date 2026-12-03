import "server-only";
import { FOLLOW_UP_INTENTS, isSafeRef, isValidSlug, MAX_FOLLOW_UPS, MAX_RANGE, parseCompareSpec, parseGitHubUrl, parseRepoSlug, type FollowUpIntent } from "@exit-interview/core";
import { UserError } from "./respond";

/**
 * Every rule for input that arrives over HTTP lives here, so each route reads like a list of
 * the parameters it accepts. Each function either returns a clean value or throws a UserError
 * with a sentence the person can act on.
 */

// Control characters, including NUL, never belong in any parameter.
const CONTROL = /[\u0000-\u001f\u007f]/;

function text(input: unknown, name: string, max: number): string {
  if (typeof input !== "string" || input.trim() === "") throw new UserError(`Missing ${name}.`);
  if (input.length > max) throw new UserError(`The ${name} is too long.`);
  if (CONTROL.test(input)) throw new UserError(`The ${name} contains characters that aren't allowed.`);
  return input.trim();
}

/** "owner/repo" or a GitHub URL. Only github.com is ever contacted (SSRF guard). */
export function repoSlug(input: unknown): { owner: string; repo: string } {
  const raw = typeof input === "string" ? input : "";
  if (raw.length > 200 || CONTROL.test(raw)) throw new UserError("Use the form owner/repository, for example expressjs/cors.");
  const slug = raw ? parseRepoSlug(raw) : null;
  if (!slug || !isValidSlug(slug.owner, slug.repo)) throw new UserError("Use the form owner/repository, for example expressjs/cors.");
  return slug;
}

/**
 * A path inside the repository. Absolute paths, parent segments and anything that git could read
 * as an option are refused here; the engine checks again that the path stays inside the clone.
 */
export function filePath(input: unknown): string {
  const p = text(input, "file", 512).replace(/\\/g, "/");
  if (p.startsWith("/") || p.startsWith("-") || /^[a-z]:/i.test(p) || p.split("/").some((s) => s === "..")) {
    throw new UserError("That file path isn't inside the repository.");
  }
  return p;
}

export function lineNumber(input: unknown): number {
  const n = typeof input === "string" && /^\d+$/.test(input) ? Number(input) : input;
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 1 || n > 1_000_000) throw new UserError("Choose a line.");
  return n;
}

/** A full or abbreviated commit id, so user input never reaches git as an option or a ref expression. */
export function revision(input: unknown): string | undefined {
  if (input == null || input === "") return undefined;
  if (typeof input !== "string" || !/^[0-9a-f]{7,40}$/i.test(input)) throw new UserError("That revision is not a commit id.");
  return input.toLowerCase();
}

/** 35, "35", "#35" or a pull request URL. */
export function pullNumber(input: unknown): number {
  const raw = typeof input === "number" ? String(input) : typeof input === "string" ? input.trim() : "";
  const m = raw.match(/^#?(\d{1,9})$/) ?? raw.match(/\/pull\/(\d{1,9})(?:[/?#]|$)/);
  const n = m ? Number(m[1]) : NaN;
  if (!Number.isSafeInteger(n) || n < 1) throw new UserError("Give a pull request number, for example 35.");
  return n;
}

/** Optional free-text question for the model. Capped, control characters removed. */
export function question(input: unknown): string | undefined {
  if (typeof input !== "string") return undefined;
  const q = input.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, 500);
  return q || undefined;
}

/** Follow-up spec, Req 1 and 2: which follow-up. */
export function followUpIntent(input: unknown): FollowUpIntent {
  if (typeof input !== "string" || !(FOLLOW_UP_INTENTS as readonly string[]).includes(input)) throw new UserError("Choose a follow-up, or ask a question.");
  return input as FollowUpIntent;
}

/**
 * Follow-up spec, Req 4.1 and 2.4: the questions asked so far in this conversation, oldest first.
 * At most MAX_FOLLOW_UPS - 1 of them, so a conversation never passes MAX_FOLLOW_UPS follow-ups.
 */
export function earlierQuestions(input: unknown): string[] {
  if (input == null) return [];
  if (!Array.isArray(input)) throw new UserError("Earlier questions must be a list.");
  if (input.length >= MAX_FOLLOW_UPS) throw new UserError(`A conversation can have at most ${MAX_FOLLOW_UPS} follow-ups. Pick the line again to start a new one.`);
  return input.map((q) => {
    const clean = typeof q === "string" ? question(q.slice(0, 300)) : undefined;
    if (!clean) throw new UserError("Each earlier question must be text.");
    return clean;
  });
}

/** Optional last line of a range: after `start`, at most MAX_RANGE lines in all. */
export function endLine(input: unknown, start: number): number | undefined {
  if (input == null || input === "") return undefined;
  const n = lineNumber(input);
  if (n < start || n - start + 1 > MAX_RANGE) throw new UserError(`Choose at most ${MAX_RANGE} lines, top to bottom.`);
  return n === start ? undefined : n;
}

/** "a...b", "a..b" or a github.com compare link; both sides must be safe ref names. */
export function compareRange(input: unknown): { base: string; head: string } {
  const raw = text(input, "comparison", 420);
  const link = raw.startsWith("https://") ? parseGitHubUrl(raw) : null;
  const spec = link?.kind === "compare" ? { base: link.base, head: link.head } : parseCompareSpec(raw);
  if (!spec) throw new UserError("Give two branches or commits like main...feature, or a GitHub compare link.");
  for (const r of [spec.base, spec.head]) {
    if (r.includes(":")) throw new UserError("Compare links between forks aren't supported yet.");
    if (!isSafeRef(r)) throw new UserError(`"${r.slice(0, 60)}" isn't a branch, tag or commit name.`);
  }
  return spec;
}

/** "{ref}/{path}" from a github.com blob link. The engine splits it against the clone. */
export function blobRest(input: unknown): string {
  const raw = text(input, "link", 1024).replace(/\\/g, "/");
  const parts = raw.split("/").filter(Boolean);
  if (parts.length < 2 || raw.startsWith("-") || parts.some((p) => p === ".." || p === ".")) throw new UserError("That link doesn't name a file in the repository.");
  return parts.join("/");
}

/** A contributor's name as the app shows it. */
export function personName(input: unknown): string {
  return text(input, "name", 120);
}

/** Full commit id. */
export function commitSha(input: unknown): string {
  if (typeof input !== "string" || !/^[0-9a-f]{40}$/i.test(input)) throw new UserError("That isn't a full commit id.");
  return input.toLowerCase();
}

export const VERDICTS = ["useful", "noisy", "incorrect", "missing"] as const;
export type Verdict = (typeof VERDICTS)[number];

export function verdict(input: unknown): Verdict {
  if (typeof input !== "string" || !(VERDICTS as readonly string[]).includes(input)) throw new UserError("Choose useful, noisy, incorrect or missing context.");
  return input as Verdict;
}

/** What a finding belonged to: "#35" or "base...head". */
export function feedbackTarget(input: unknown): string {
  const raw = text(input, "target", 420);
  if (/^#\d{1,9}$/.test(raw)) return raw;
  const spec = parseCompareSpec(raw);
  if (spec && isSafeRef(spec.base) && isSafeRef(spec.head)) return `${spec.base}...${spec.head}`;
  throw new UserError("Feedback must name a pull request or a comparison.");
}

/** The risk policy version, a date. */
export function policyVersion(input: unknown): string {
  if (typeof input !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input)) throw new UserError("Missing policy version.");
  return input;
}

/** Optional short free text: control characters removed, capped. */
export function shortText(input: unknown, max = 280): string | undefined {
  if (typeof input !== "string") return undefined;
  const t = input.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
  return t || undefined;
}

export function days(input: unknown): number {
  const n = Number(input);
  return Math.min(3650, Math.max(1, Number.isFinite(n) && n > 0 ? Math.round(n) : 180));
}
