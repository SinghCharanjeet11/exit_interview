import "server-only";
import { isValidSlug, parseRepoSlug } from "@exit-interview/core";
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

export function days(input: unknown): number {
  const n = Number(input);
  return Math.min(3650, Math.max(1, Number.isFinite(n) && n > 0 ? Math.round(n) : 180));
}
