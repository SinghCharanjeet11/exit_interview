import type { FileArea } from "./diff";

/**
 * Risk findings spec: priority and evidence quality for one Before-you-merge finding.
 * Pure: every input is data that was already read from git or GitHub. A model never takes part.
 * Changing a rule means changing RISK_POLICY, which every surface prints.
 */
export const RISK_POLICY = "2026-12-03";

export type Priority = "high" | "medium" | "low";
export type EvidenceQuality = "strong" | "partial" | "weak" | "unavailable";
export type SignalType =
  | "closes-issue"
  | "linked-issue"
  | "linked-pr"
  | "explained-commit"
  | "bug-fix"
  | "security"
  | "compatibility"
  | "test-changed"
  | "revert"
  | "reviewed";

export interface Signal {
  type: SignalType;
  /** Short label, e.g. "Closes issue #73". */
  label: string;
  /** One plain sentence: what was found and where. */
  detail: string;
  /** Sources the signal rests on. */
  urls: string[];
}

export interface FactRef {
  number: number;
  kind: "issue" | "pull-request" | "unknown";
  url: string;
  closing: boolean;
  /** Set when the issue or pull request was read from GitHub. */
  title?: string;
  body?: string;
}

export interface FindingFacts {
  subject: string;
  body: string;
  commitUrl: string;
  area: FileArea;
  refs: FactRef[];
  /** Review threads on the first linked pull request, when GitHub could be asked. */
  reviews: { pr: number; url: string; count: number } | null;
  /** Test files changed by the writing commit. */
  testsInCommit: string[];
  lineage: { kind: "revert" | "cherry-pick"; sha: string | null } | null;
  /** The clone has shallow history. */
  historyLimited?: boolean;
  /** False when the lines could not be traced at all. */
  traced?: boolean;
}

export interface Assessment {
  documented: boolean;
  priority: Priority;
  priorityReason: string;
  evidence: EvidenceQuality;
  evidenceReason: string;
  signals: Signal[];
  unknowns: string[];
  actions: string[];
}

export const PRIORITY_LABEL: Record<Priority, string> = { high: "High priority", medium: "Medium priority", low: "Low priority" };
export const EVIDENCE_LABEL: Record<EvidenceQuality, string> = {
  strong: "Strong evidence",
  partial: "Partial evidence",
  weak: "Weak evidence",
  unavailable: "Evidence unavailable",
};

/** Same rule as the change-check spec, Req 2.3. */
export function isDocumented(f: Pick<FindingFacts, "refs" | "body">): boolean {
  return f.refs.length > 0 || f.body.trim().length >= 40;
}

const EXPLAINS = 40;

const WORDS: Record<"bug-fix" | "security" | "compatibility", RegExp> = {
  "bug-fix": /\b(fix(?:es|ed|ing)?|bugs?|regressions?|crash(?:es|ed|ing)?|broke|broken|breaks|workaround|hotfix|incorrect(?:ly)?|wrong)\b/i,
  security: /\b(security|secure|vulnerabl\w*|vulnerabilit\w*|CVE-\d{4}-\d+|XSS|CSRF|SSRF|injection|sanitis\w*|sanitiz\w*|authentication|authorization|authorisation|auth|permissions?|privileges?|access control|bypass(?:es|ed)?)\b/i,
  compatibility: /\b(IE ?\d{1,2}|internet explorer|safari|firefox|legacy|backwards?[- ]compat\w*|compatib\w*|polyfill\w*|older browsers?|node(?:\.js)? ?v?\d{1,2}|smart ?tvs?)\b/i,
};
/** Housekeeping words: a "fix typo" commit is not a bug fix. */
const HOUSEKEEPING = /\b(typos?|spelling|lint\w*|formatting|whitespace|indentation|comments?|docs?|readme)\b/i;

interface Text {
  where: string;
  text: string;
  url: string;
}

function texts(f: FindingFacts): Text[] {
  const out: Text[] = [{ where: "the commit message", text: `${f.subject}\n${f.body}`, url: f.commitUrl }];
  for (const r of f.refs) {
    const name = r.kind === "pull-request" ? `pull request #${r.number}` : r.kind === "issue" ? `issue #${r.number}` : `#${r.number}`;
    if (r.title || r.body) out.push({ where: name, text: `${r.title ?? ""}\n${r.body ?? ""}`, url: r.url });
  }
  return out;
}

function findWord(kind: keyof typeof WORDS, all: Text[]): { word: string; t: Text } | null {
  for (const t of all) {
    // A housekeeping subject cancels the bug-fix reading of that same text.
    if (kind === "bug-fix" && HOUSEKEEPING.test(t.text.split("\n")[0] ?? "")) continue;
    const m = WORDS[kind].exec(t.text);
    if (m) return { word: m[1] ?? m[0], t };
  }
  return null;
}

const refName = (r: FactRef) => (r.kind === "pull-request" ? `pull request #${r.number}` : r.kind === "issue" ? `issue #${r.number}` : `#${r.number}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function signalsFor(f: FindingFacts): Signal[] {
  const out: Signal[] = [];
  const closing = f.refs.find((r) => r.closing);
  if (closing) {
    out.push({
      type: "closes-issue",
      label: `Closes ${refName(closing)}`,
      detail: `The commit that wrote these lines says it fixes or closes ${refName(closing)}${closing.title ? `: "${closing.title}"` : ""}.`,
      urls: [closing.url],
    });
  }
  const issues = f.refs.filter((r) => r.kind !== "pull-request" && r !== closing);
  if (issues.length) {
    out.push({
      type: "linked-issue",
      label: `Links ${issues.map(refName).join(", ")}`,
      detail: `The commit message refers to ${issues.map(refName).join(" and ")}.`,
      urls: issues.map((r) => r.url),
    });
  }
  const pulls = f.refs.filter((r) => r.kind === "pull-request" && r !== closing);
  if (pulls.length) {
    out.push({
      type: "linked-pr",
      label: `Merged through ${pulls.map(refName).join(", ")}`,
      detail: `The lines arrived through ${pulls.map(refName).join(" and ")}${pulls[0]?.title ? `: "${pulls[0].title}"` : ""}.`,
      urls: pulls.map((r) => r.url),
    });
  }
  if (f.body.trim().length >= EXPLAINS) {
    out.push({ type: "explained-commit", label: "Commit explains itself", detail: "The commit message has a body that explains the change.", urls: [f.commitUrl] });
  }
  const all = texts(f);
  const describe: Record<keyof typeof WORDS, (w: string) => string> = {
    "bug-fix": (w) => `Mentions a bug fix ("${w}")`,
    security: (w) => `Mentions security ("${w}")`,
    compatibility: (w) => `Mentions compatibility ("${w}")`,
  };
  for (const kind of ["bug-fix", "security", "compatibility"] as const) {
    const hit = findWord(kind, all);
    if (!hit) continue;
    out.push({
      type: kind,
      label: describe[kind](hit.word),
      detail: `${cap(hit.t.where)} uses the word "${hit.word}". This is a word match, not a confirmed ${kind === "bug-fix" ? "bug fix" : kind === "security" ? "security fix" : "compatibility requirement"}.`,
      urls: [hit.t.url],
    });
  }
  if (f.testsInCommit.length) {
    const shown = f.testsInCommit.slice(0, 3);
    out.push({
      type: "test-changed",
      label: `Test changed with it`,
      detail: `The same commit changed ${shown.join(", ")}${f.testsInCommit.length > 3 ? ` and ${f.testsInCommit.length - 3} more test files` : ""}.`,
      urls: [f.commitUrl],
    });
  }
  if (f.lineage) {
    out.push({
      type: "revert",
      label: f.lineage.kind === "revert" ? "Came from a revert" : "Cherry-picked",
      detail:
        f.lineage.kind === "revert"
          ? `These lines were restored by a revert${f.lineage.sha ? ` of ${f.lineage.sha.slice(0, 7)}` : ""}: someone undid a change on purpose.`
          : `These lines were cherry-picked${f.lineage.sha ? ` from ${f.lineage.sha.slice(0, 7)}` : ""}, usually to bring a fix to another branch.`,
      urls: [f.commitUrl],
    });
  }
  if (f.reviews && f.reviews.count > 0) {
    out.push({
      type: "reviewed",
      label: `Reviewed in pull request #${f.reviews.pr}`,
      detail: `Pull request #${f.reviews.pr} has ${f.reviews.count} review comment${f.reviews.count === 1 ? "" : "s"} with substance.`,
      urls: [f.reviews.url],
    });
  }
  return out;
}

export function assessFinding(f: FindingFacts): Assessment {
  const documented = isDocumented(f);
  const signals = signalsFor(f);
  const has = (t: SignalType) => signals.some((s) => s.type === t);
  const linked = f.refs.length > 0;
  const linkRead = f.refs.some((r) => r.title !== undefined);
  const explained = f.body.trim().length >= EXPLAINS || f.refs.some((r) => (r.body ?? "").trim().length >= EXPLAINS);
  const closing = f.refs.find((r) => r.closing);

  // Evidence quality (Req 2.6).
  let evidence: EvidenceQuality;
  let evidenceReason: string;
  if (f.traced === false) {
    evidence = "unavailable";
    evidenceReason = "The lines could not be traced back to the commit that wrote them.";
  } else if (linkRead && (explained || closing || (f.reviews?.count ?? 0) > 0)) {
    evidence = "strong";
    const read = f.refs.filter((r) => r.title !== undefined).map(refName);
    const plus = closing ? "the commit says it closes it" : explained ? "the change is explained in writing" : `pull request #${f.reviews!.pr} was reviewed`;
    evidenceReason = `${cap(read.slice(0, 2).join(" and "))} ${read.length === 1 ? "was" : "were"} read, and ${plus}.`;
  } else if (linked || explained) {
    evidence = "partial";
    evidenceReason =
      linked && !linkRead
        ? `The commit links ${f.refs.map(refName).slice(0, 2).join(" and ")}, but ${f.refs.length === 1 ? "it" : "they"} could not be read.`
        : linkRead
          ? `${cap(f.refs.filter((r) => r.title !== undefined).map(refName)[0] ?? "the link")} was read, but neither it nor the commit explains the change.`
          : "Only the commit message explains the change; no issue or pull request is linked.";
  } else {
    evidence = "weak";
    evidenceReason = "Only a one-line commit message; nothing links or explains it.";
  }

  // Priority (Req 2.2–2.5). Age and authorship are deliberately not inputs.
  const bugWithLink = has("bug-fix") && linked;
  const direct: Signal | undefined =
    signals.find((s) => s.type === "closes-issue") ??
    signals.find((s) => s.type === "security") ??
    (has("test-changed") && documented ? signals.find((s) => s.type === "test-changed") : undefined) ??
    (bugWithLink ? signals.find((s) => s.type === "bug-fix") : undefined);
  const codeLike = f.area === "code" || f.area === "config";
  let priority: Priority;
  let priorityReason: string;
  if (!documented) {
    priority = "low";
    priorityReason = "No issue, pull request or explanation is linked to the commit that wrote these lines.";
  } else if (direct && codeLike && (evidence === "strong" || evidence === "partial")) {
    priority = "high";
    priorityReason = `${direct.label}${direct.type === "test-changed" ? " in a documented commit" : ""}, and these are ${f.area === "config" ? "configuration" : "code"} lines.`;
  } else {
    priority = "medium";
    priorityReason = direct
      ? !codeLike
        ? `${direct.label}, but the lines are in ${f.area === "test" ? "a test" : "documentation"}.`
        : `${direct.label}, but the evidence is weak.`
      : "Written for a documented reason, without a bug-fix, security or test signal.";
  }

  // Unknowns (Req 3.1).
  const unknowns: string[] = [];
  if (documented) {
    if (linked && !linkRead) unknowns.push("The linked issue or pull request could not be read (GitHub was unavailable or rate-limited).");
    if (!linked) unknowns.push("No issue or pull request is linked, so the reason rests on the commit message alone.");
    if (!f.testsInCommit.length) unknowns.push("No test was changed in the same commit, so no test is known to protect these lines.");
    unknowns.push("History can't show whether the original reason still applies today.");
  }
  if (f.historyLimited) unknowns.push("The clone has shallow history, so older commits may be missing.");

  // Suggested actions (Req 3.2): at most three, all for a human.
  const actions: string[] = [];
  if (priority !== "low") {
    const issue = closing ?? f.refs.find((r) => r.kind === "issue") ?? f.refs[0];
    if (issue) actions.push(`Read ${refName(issue)} and check that its scenario still works after this change.`);
    else actions.push("Read the commit message and check that what it describes still works after this change.");
    if (f.testsInCommit.length) actions.push(`Run ${f.testsInCommit[0]}: it was changed together with these lines.`);
    else if (codeLike) actions.push("Keep or add a regression test for this behaviour before merging.");
    if (has("security")) actions.push("Ask someone who knows the security rules of this area to review the change.");
    else if (has("compatibility")) actions.push("Check that the environments named in the history are still supported.");
    else if (f.reviews && f.reviews.count > 0) actions.push(`Read the review discussion on pull request #${f.reviews.pr}.`);
  }

  return { documented, priority, priorityReason, evidence, evidenceReason, signals, unknowns, actions: actions.slice(0, 3) };
}

const P_ORDER: Priority[] = ["high", "medium", "low"];
export const priorityRank = (p: Priority) => P_ORDER.indexOf(p);
