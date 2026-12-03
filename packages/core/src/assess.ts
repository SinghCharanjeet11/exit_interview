import type { EvidenceQuality } from "./risk";
import type { Evidence, LineTrace } from "./types";

/**
 * Evidence trust spec, Req 1–2: how well the history supports an explanation, and what it
 * cannot tell. Fixed rules over data that was read; a model never takes part. Pure.
 */
export interface AnswerAssessment {
  quality: EvidenceQuality;
  reason: string;
  unknowns: string[];
  /** Date of the commit that last changed the line with intent, if any. */
  unchangedSince: string | null;
}

export interface AssessAnswerInput {
  trace: LineTrace;
  evidence: Evidence[];
  /** GitHub refused or rate-limited requests, so discussion could not be read. */
  rateLimited?: boolean;
  /** GitHub was not asked at all (no client). */
  offline?: boolean;
  shallow?: boolean;
  /** The commit limit the trace ran with. */
  maxCommits?: number;
  now?: number;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function monthYear(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function age(fromIso: string, now: number): string | null {
  const ms = now - Date.parse(fromIso);
  if (!Number.isFinite(ms) || ms < 0) return null;
  const years = Math.floor(ms / (365.25 * 86_400_000));
  if (years >= 1) return `${years} year${years === 1 ? "" : "s"}`;
  const months = Math.floor(ms / (30.44 * 86_400_000));
  return months >= 1 ? `${months} month${months === 1 ? "" : "s"}` : "less than a month";
}

export function assessAnswer(input: AssessAnswerInput): AnswerAssessment {
  const { trace, evidence } = input;
  const now = input.now ?? Date.now();
  const unknowns: string[] = [];
  const writer = trace.latest;
  const what = trace.endLine && trace.endLine !== trace.line ? "these lines" : "this line";

  if (!writer || trace.history.length === 0) {
    return { quality: "unavailable", reason: `No commit in the available history touches ${what}.`, unknowns: ["The history needed to explain it isn't in this clone."], unchangedSince: null };
  }

  const discussion = (e: Evidence) => e.kind === "issue" || e.kind === "pull-request";
  const forWriter = evidence.filter((e) => e.via === writer.sha && discussion(e));
  const older = evidence.filter((e) => e.via !== writer.sha && discussion(e));
  const explained = writer.body.trim().length >= 40;
  const allNoise = trace.meaningful.length === 1 && writer.noise;

  let quality: AnswerAssessment["quality"];
  let reason: string;
  const name = (e: Evidence) => {
    const n = e.url.match(/\/(?:issues|pull)\/(\d+)/)?.[1];
    return e.kind === "issue" ? `issue #${n ?? "?"}` : `pull request #${n ?? "?"}`;
  };
  if (forWriter.length && !allNoise) {
    quality = "strong";
    reason = `Traced to the commit that wrote ${what}, and ${forWriter.slice(0, 2).map(name).join(" and ")} behind that commit ${forWriter.length === 1 ? "was" : "were"} read.`;
  } else if (explained || older.length || (forWriter.length && allNoise)) {
    quality = "partial";
    reason = allNoise
      ? "Every commit that touched it was formatting or a move, so the commit shown may not be the one that explains it."
      : explained
        ? "The commit that wrote it explains itself, but no pull request or issue behind it was read."
        : `Only ${older.slice(0, 2).map(name).join(" and ")}, behind an older commit, discusses it.`;
  } else {
    quality = "weak";
    reason = "Only the one-line message of the commit that wrote it; nothing links or explains it.";
  }

  if (!forWriter.length) {
    unknowns.push(
      input.rateLimited
        ? "GitHub's rate limit was reached, so pull requests and issues weren't read."
        : input.offline
          ? "GitHub wasn't asked, so pull requests and issues weren't read."
          : "No pull request or issue is linked to the commit that wrote it.",
    );
  } else if (input.rateLimited) {
    unknowns.push("GitHub's rate limit was reached part-way, so some discussion may be missing.");
  }
  if (allNoise) unknowns.push("Every commit that touched it only reformatted or moved code.");
  if (input.maxCommits && trace.history.length >= input.maxCommits) unknowns.push(`History was read up to ${input.maxCommits} commits; older changes weren't read.`);
  if (input.shallow) unknowns.push("The clone has shallow history, so older commits may be missing.");

  const span = age(writer.date, now);
  const later = trace.history.findIndex((c) => c.sha === writer.sha);
  const touchedSince = later > 0 ? ` (${later} formatting or move commit${later === 1 ? "" : "s"} since)` : "";
  unknowns.push(
    `Its meaning hasn't changed since ${monthYear(writer.date)}${span ? `, ${span} ago` : ""}${touchedSince}. History can't show whether the original reason still applies.`,
  );

  return { quality, reason, unknowns, unchangedSince: writer.date };
}
