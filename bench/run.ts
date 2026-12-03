/**
 * npm run bench: build every scenario as a throwaway repository, run Before you merge on it,
 * and score the result against our labels. Also checks quote-only parity: the same sources and
 * evidence label with and without a language model. Writes docs/benchmark/README.md and
 * docs/benchmark/results.json. Offline: GitHub is a stub that knows each scenario's issues.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  askFollowUp,
  askGhost,
  checkChange,
  FOLLOW_UP_INTENTS,
  quotesIn,
  RISK_POLICY,
  renderChangeMarkdown,
  type ChangeReport,
  type FollowUpResult,
  type GitHubClient,
  type LlmConfig,
} from "@exit-interview/core";
import { SCENARIOS, type Commit, type Scenario } from "./scenarios";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "docs", "benchmark");

function git(cwd: string, args: string[], env: Record<string, string> = {}) {
  return execFileSync("git", ["-C", cwd, ...args], { stdio: "pipe", encoding: "utf8", env: { ...process.env, ...env } }).trim();
}

function commit(dir: string, c: Commit) {
  if (c.move) {
    mkdirSync(path.dirname(path.join(dir, c.move[1])), { recursive: true });
    git(dir, ["mv", c.move[0], c.move[1]]);
  }
  for (const [file, text] of Object.entries(c.files)) {
    const p = path.join(dir, file);
    if (text === null) rmSync(p, { force: true });
    else {
      mkdirSync(path.dirname(p), { recursive: true });
      writeFileSync(p, text);
    }
  }
  git(dir, ["add", "-A"]);
  const who = c.author ?? "Ada";
  const email = `${who.toLowerCase()}@example.com`;
  const date = `${c.date}T10:00:00Z`;
  git(dir, ["commit", "-q", "--allow-empty", "-m", c.message], {
    GIT_AUTHOR_NAME: who,
    GIT_AUTHOR_EMAIL: email,
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_NAME: who,
    GIT_COMMITTER_EMAIL: email,
    GIT_COMMITTER_DATE: date,
  });
  return git(dir, ["rev-parse", "HEAD"]);
}

/** A GitHub client that only knows the scenario's fixtures: offline and deterministic. */
function stubGitHub(s: Scenario, shas: string[]): GitHubClient {
  const url = (n: number) => `https://github.com/bench/${s.id}/issues/${n}`;
  const user = { login: "maintainer" };
  return {
    owner: "bench",
    repo: s.id,
    rateLimited: false,
    requests: 0,
    async pullsForCommit(sha: string) {
      return (s.pulls ?? [])
        .filter((p) => shas[p.commit] === sha)
        .map((p) => ({ number: p.number, title: p.title, body: p.body ?? null, html_url: url(p.number), user, created_at: "2019-01-01T00:00:00Z" }));
    },
    async pull(n: number) {
      const i = s.issues?.[n];
      return i?.pull ? { number: n, title: i.title, body: i.body ?? null, html_url: url(n), user, created_at: "2019-01-01T00:00:00Z" } : null;
    },
    async issue(n: number) {
      const i = s.issues?.[n];
      return i ? { number: n, title: i.title, body: i.body ?? null, html_url: url(n), user, created_at: "2019-01-01T00:00:00Z", ...(i.pull ? { pull_request: {} } : {}) } : null;
    },
    async reviews(n: number) {
      const p = (s.pulls ?? []).find((x) => x.number === n);
      return Array.from({ length: p?.reviews ?? 0 }, (_, k) => ({ id: k + 1, body: "Looks good, but why 20?", html_url: `${url(n)}#review-${k}`, user, submitted_at: "2019-06-01T00:00:00Z", state: "APPROVED" }));
    },
    async reviewComments() {
      return [];
    },
    async issueComments() {
      return [];
    },
  } as unknown as GitHubClient;
}

/** A model that cites the first source for every sentence it is given, to test parity. */
const stubModel: LlmConfig = {
  baseUrl: "http://bench",
  apiKey: "bench",
  model: "bench",
  fetchImpl: async () =>
    new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ sentences: [{ text: "The commit records why this exists.", cites: ["E1"] }] }) } }] }), { status: 200 }),
};

interface Row {
  id: string;
  group: Scenario["group"];
  title: string;
  expect: Scenario["label"]["expect"];
  why: string;
  findings: { priority: string; evidence: string; documented: boolean; signals: string[] }[];
  high: number;
  warned: number;
  pass: boolean;
  evidenceOk: boolean | null;
  partialScan: boolean;
  partialLabelled: boolean;
  duplicates: number;
  parity: boolean | null;
  citesValid: boolean | null;
  /** Follow-up spec: every follow-up reply cites returned sources, quotes them exactly and keeps the first answer's ids. */
  followUpsValid: boolean | null;
  followUpReplies: number;
  note: string;
}

async function runScenario(s: Scenario): Promise<Row> {
  const tmp = mkdtempSync(path.join(tmpdir(), `bench-${s.id}-`));
  try {
    const origin = path.join(tmp, "origin");
    mkdirSync(origin);
    git(origin, ["init", "-q", "-b", "main"]);
    git(origin, ["config", "core.autocrlf", "false"]);
    const shas = s.history.map((c) => commit(origin, c));
    let dir = origin;
    if (s.depth) {
      dir = path.join(tmp, "clone");
      execFileSync("git", ["clone", "-q", `--depth=${s.depth}`, `file://${origin.split(path.sep).join("/")}`, dir], { stdio: "pipe" });
      git(dir, ["config", "core.autocrlf", "false"]);
    }
    const base = git(dir, ["rev-parse", "HEAD"]);
    const head = commit(dir, s.change);
    const gh = s.offline ? null : stubGitHub(s, shas);
    const report: ChangeReport = await checkChange({ repoDir: dir, base, head, gh, slug: { owner: "bench", repo: s.id }, maxFileLines: s.maxFileLines });
    const md = renderChangeMarkdown(report);

    const documented = report.findings.filter((f) => f.documented);
    const high = documented.filter((f) => f.priority === "high").length;
    const warned = documented.filter((f) => f.priority !== "low").length;
    const pass = s.label.expect === "high" ? high > 0 : s.label.expect === "warn" ? warned > 0 : high === 0;
    const top = documented[0];
    const evidenceOk = s.label.evidence && top ? s.label.evidence.includes(top.evidence) : s.label.evidence ? false : null;

    const sk = report.coverage.skipped;
    const partialScan = report.coverage.historyLimited || sk.limit + sk.tooLarge + sk.traceFailed > 0;
    const partialLabelled = !partialScan || /shallow history|too large to trace|over the limit|could not be traced/.test(md);

    const seen = new Set<string>();
    let duplicates = 0;
    for (const f of report.findings)
      for (const l of f.locations)
        for (const n of l.lines) {
          const k = `${l.file}:${n}`;
          if (seen.has(k)) duplicates++;
          seen.add(k);
        }

    // Quote-only parity on the first warned line, explained as it was at the base.
    let parity: boolean | null = null;
    let citesValid: boolean | null = null;
    let followUpsValid: boolean | null = null;
    let followUpReplies = 0;
    const loc = top?.locations[0];
    if (top && loc) {
      const ask = { repoDir: dir, file: loc.file, line: loc.lines[0]!, rev: base, gh };
      const plain = await askGhost(ask);
      const model = await askGhost({ ...ask, llm: stubModel });
      const facts = (r: typeof plain) => JSON.stringify(r.evidence.map((e) => [e.id, e.kind, e.author, e.date, e.url, e.title ?? "", e.basis ?? ""]));
      parity = facts(plain) === facts(model) && JSON.stringify(plain.assessment) === JSON.stringify(model.assessment);
      const ids = new Set(plain.evidence.map((e) => e.id));
      citesValid = [plain, model].every((r) => r.answer.sentences.every((x) => x.cites.length > 0 && x.cites.every((c) => ids.has(c))));

      // Follow-ups on the same line: the four suggested ones, then a free question with and without a model.
      const replies: FollowUpResult[] = [];
      for (const intent of FOLLOW_UP_INTENTS.filter((i) => i !== "question")) replies.push(await askFollowUp({ ...ask, intent }));
      const q = { ...ask, intent: "question" as const, question: "Why was this changed?", earlier: ["Show the whole discussion"] };
      replies.push(await askFollowUp(q), await askFollowUp({ ...q, llm: stubModel }));
      const firstId = new Map(plain.evidence.map((e) => [`${e.kind} ${e.url}`, e.id]));
      const norm = (t: string) => t.toLowerCase().replace(/\s+/g, " ");
      followUpReplies = replies.length;
      followUpsValid = replies.every((r) => {
        const byId = new Map(r.evidence.map((e) => [e.id, e]));
        const stable = r.evidence.every((e) => (firstId.get(`${e.kind} ${e.url}`) ?? e.id) === e.id);
        return (
          stable &&
          r.answer.sentences.every((x) => {
            if (!x.cites.length || !x.cites.every((c) => byId.has(c))) return false;
            const src = x.cites.map((c) => norm(`${byId.get(c)!.text} ${byId.get(c)!.title ?? ""}`));
            return quotesIn(x.text).every((qt) => src.some((t) => t.includes(norm(qt))));
          })
        );
      });
    }

    const note =
      !pass && s.label.expect === "high"
        ? "Missed: no high-priority warning."
        : !pass && s.label.expect === "warn"
          ? "Missed: no warning above low."
          : !pass
            ? "False alarm: a high-priority warning on a harmless change."
            : evidenceOk === false
              ? `Evidence was ${top?.evidence ?? "none"}, labelled ${s.label.evidence!.join(" or ")}.`
              : "";

    return {
      id: s.id,
      group: s.group,
      title: s.title,
      expect: s.label.expect,
      why: s.label.why,
      findings: report.findings.map((f) => ({ priority: f.priority, evidence: f.evidence, documented: f.documented, signals: f.signals.map((x) => x.type) })),
      high,
      warned,
      pass,
      evidenceOk,
      partialScan,
      partialLabelled,
      duplicates,
      parity,
      citesValid,
      followUpsValid,
      followUpReplies,
      note,
    };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

const rows: Row[] = [];
for (const s of SCENARIOS) {
  const r = await runScenario(s);
  rows.push(r);
  console.log(`${r.pass ? "pass" : "MISS"} ${r.id} ${r.title}${r.note ? ` — ${r.note}` : ""}`);
}

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "n/a");
const flagged = rows.filter((r) => r.high > 0);
const highCorrect = flagged.filter((r) => r.expect !== "quiet").length;
const positives = rows.filter((r) => r.group === "positive");
const negatives = rows.filter((r) => r.group === "negative");
const partial = rows.filter((r) => r.partialScan);
const parityRows = rows.filter((r) => r.parity !== null);
const findingsTotal = rows.reduce((n, r) => n + r.findings.length, 0);
const dupTotal = rows.reduce((n, r) => n + r.duplicates, 0);

const metrics = {
  policy: RISK_POLICY,
  scenarios: rows.length,
  passed: rows.filter((r) => r.pass).length,
  highPrecision: { value: pct(highCorrect, flagged.length), correct: highCorrect, flagged: flagged.length, gate: "≥ 80%" },
  positiveRecall: { value: pct(positives.filter((r) => r.high > 0).length, positives.length), gate: "reported, not gated" },
  negativeFalseAlarms: { value: negatives.filter((r) => r.high > 0).length, of: negatives.length },
  negativeAnyWarning: { value: negatives.filter((r) => r.warned > 0).length, of: negatives.length },
  duplicates: { value: pct(dupTotal, Math.max(1, findingsTotal)), gate: "< 5%" },
  partialScanTransparency: { value: pct(partial.filter((r) => r.partialLabelled).length, partial.length), of: partial.length, gate: "100%" },
  quoteOnlyParity: { value: pct(parityRows.filter((r) => r.parity).length, parityRows.length), of: parityRows.length, gate: "100%" },
  citationValidity: { value: pct(parityRows.filter((r) => r.citesValid).length, parityRows.length), gate: "100%" },
  followUpValidity: {
    value: pct(parityRows.filter((r) => r.followUpsValid).length, parityRows.length),
    replies: parityRows.reduce((n, r) => n + r.followUpReplies, 0),
    gate: "100%",
  },
};

mkdirSync(outDir, { recursive: true });
writeFileSync(path.join(outDir, "results.json"), JSON.stringify({ metrics, rows }, null, 2) + "\n");

const md: string[] = [
  "# Before you merge: benchmark",
  "",
  `Run with \`npm run bench\`. Rules version (policy) ${RISK_POLICY}. ${rows.length} scenarios, each a small repository built from scratch, checked offline against a stub GitHub that knows only the scenario's issues.`,
  "",
  "**The labels are ours.** The Exit Interview team wrote every scenario and decided what a careful reviewer would want. They are not judgements by the maintainers of any real project.",
  "",
  "**Read the scores with that in mind.** The same team wrote the rules and the scenarios, so a high score mostly shows the rules do what we intended and keep doing it after changes. It is a regression benchmark, not evidence of accuracy on real repositories. Real accuracy needs labels from maintainers, which is what the feedback buttons under each warning collect.",
  "",
  "## Results",
  "",
  "| Measure | Result | Gate |",
  "| --- | --- | --- |",
  `| Scenarios matching their label | ${metrics.passed} of ${rows.length} | |`,
  `| High-priority precision (scenarios with a high warning that should have one) | ${metrics.highPrecision.value} (${highCorrect} of ${flagged.length}) | ≥ 80% |`,
  `| Positive scenarios with a high warning | ${metrics.positiveRecall.value} | reported |`,
  `| Negative scenarios with a high warning | ${metrics.negativeFalseAlarms.value} of ${negatives.length} | 0 |`,
  `| Negative scenarios with any warning above low | ${metrics.negativeAnyWarning.value} of ${negatives.length} | reported |`,
  `| Duplicate lines across findings | ${metrics.duplicates.value} | < 5% |`,
  `| Partial scans that say so | ${partial.filter((r) => r.partialLabelled).length} of ${partial.length} | all |`,
  `| Same sources and evidence label with and without a model | ${parityRows.filter((r) => r.parity).length} of ${parityRows.length} | all |`,
  `| Answers whose citations all exist | ${metrics.citationValidity.value} | 100% |`,
  `| Follow-up replies citing real sources, quoting them exactly and keeping source numbers (${metrics.followUpValidity.replies} replies) | ${metrics.followUpValidity.value} | 100% |`,
  "",
  "## Scenarios",
  "",
  "| ID | Group | Scenario | Label | Got | Result | Note |",
  "| --- | --- | --- | --- | --- | --- | --- |",
  ...rows.map((r) => {
    const got = r.findings.filter((f) => f.documented).map((f) => `${f.priority}/${f.evidence}`).join(", ") || "no warning";
    return `| ${r.id} | ${r.group} | ${r.title} | ${r.expect} | ${got} | ${r.pass ? "pass" : "**miss**"} | ${r.note} |`;
  }),
  "",
  "## Known misses and disagreements",
  "",
  "A scenario can match its label and still disagree on the evidence label; both kinds are listed.",
  "",
  ...(rows.some((r) => !r.pass || r.evidenceOk === false)
    ? rows.filter((r) => !r.pass || r.evidenceOk === false).map((r) => `- **${r.id}** ${r.title}. ${r.note} Label: ${r.why}`)
    : ["None in this run."]),
  "",
  "## How to read it",
  "",
  "- **high**: the scenario should produce at least one high-priority warning. **warn**: at least one warning above low. **quiet**: no high-priority warning.",
  "- Precision is counted per scenario: a scenario with a high warning is correct when its label is high or warn.",
  "- History-limited scenarios test honesty, not recall: when history is cut short or a file is skipped, the report must say so.",
  "- Every scenario's definition, with its commits, issues and label, is in `bench/scenarios.ts`.",
  "",
];
writeFileSync(path.join(outDir, "README.md"), md.join("\n"));
console.log("\n" + JSON.stringify(metrics, null, 2));
console.log(`\nWrote ${path.relative(root, path.join(outDir, "README.md"))}`);

// Gates (validation plan, section 4). A failed gate fails the run, so CI catches a rules regression.
const failed = [
  flagged.length && highCorrect / flagged.length < 0.8 ? "high-priority precision below 80%" : "",
  negatives.some((r) => r.high > 0) ? "a negative scenario got a high-priority warning" : "",
  dupTotal / Math.max(1, findingsTotal) >= 0.05 ? "duplicates at 5% or more" : "",
  partial.some((r) => !r.partialLabelled) ? "a partial scan didn't say so" : "",
  parityRows.some((r) => !r.parity) ? "quote-only mode lost source facts" : "",
  parityRows.some((r) => !r.citesValid) ? "an answer cited a missing source" : "",
  parityRows.some((r) => !r.followUpsValid) ? "a follow-up cited a missing source, misquoted one or renumbered a source" : "",
].filter(Boolean);
if (failed.length) {
  console.error(`\nGates failed: ${failed.join("; ")}`);
  process.exit(1);
}
