# Implementation status

How far the blueprint's backlog (`16-implementation-backlog.md`) is built, as of 3 Dec 2026. Each row names where the work lives so it can be checked. "Partly" means the row says exactly what is missing. Decisions behind the choices are in [`../DECISIONS.md`](../DECISIONS.md).

| ID | Item | Status | Where |
|---|---|---|---|
| EI-0001 | Map current capabilities | Done | `docs/product/DECISIONS.md` (answers to the open questions), `.kiro/steering/structure.md` |
| EI-0002 | Data contracts | Done | Changes were additive: `ChangeFinding` gained priority, evidence, signals, unknowns and actions; explain gained `endLine` and `assessment`. Old fields kept for MCP, CLI and API consumers |
| EI-0101 | Base/head revision resolution | Done | `packages/core/src/refs.ts` (`resolveCompare`: private ref namespace, explicit merge base), `change.ts` (shallow history detected and reported) |
| EI-0102 | Deleted-hunk mapping | Done | `diff.ts`, `change.ts` with `--find-renames`; benchmark scenarios P10 (whole file), N10 (rename), H04 (move), N08 (whitespace) |
| EI-0103 | History trace at base SHA | Done | Removed lines are traced at the base revision with line and file limits; skips are counted per reason in `coverage.skipped` |
| EI-0201 | Normalised evidence records | Partly | Stable IDs, kind, relation and basis on every item (`evidence.ts`). Retrieval time and access scope are not recorded: everything read is public and cached by URL |
| EI-0202 | Deterministic signal extraction | Done | `risk.ts` (`signalsFor`), each signal with source URLs; ownership is informational only. No model input |
| EI-0203 | Priority and evidence-quality policy | Done | `risk.ts`, `RISK_POLICY` version; no score or probability; "No historical warning found" wording everywhere |
| EI-0204 | Grouping and PR summary | Done | Findings grouped by writing commit, exact old ranges kept, coverage notes in `renderChangeMarkdown` |
| EI-0301 | Structured answer schema | Partly | Sentences carry a kind (fact or interpretation) and citations; unknowns come from `assess.ts`. "Possible consequences" is not a separate kind |
| EI-0302 | Citation support validation | Partly | Claim-type checks in `verify.ts`, tested in `trust.test.ts`. Rejected claims are dropped but not logged for debugging |
| EI-0303 | Prompt-injection regression suite | Done | `trust.test.ts`: hostile commit messages, issues and code through `askGhost` with a stub model |
| EI-0401 | Open from GitHub | Done | `links.ts` (property-tested), `/api/resolve`, `/open`, `/github.com/...`, bookmarklet, start screen |
| EI-0402 | Finding detail panel | Done | `ChangeView.tsx`: separate priority and evidence badges, why it fired, before merging, not known, coverage |
| EI-0403 | Reviewer feedback | Done | `/api/feedback`, buttons on each warning, privacy page `#feedback` |
| EI-0501 | Handover entry point | Done | `handover.ts`, `/api/handover`, People view dialog, `handover_note` MCP tool, `npm run handover` |
| EI-0502 | Ownership semantics | Partly | "Inactive" wording and the data window everywhere; candidate reviewers labelled as candidates. Confirmed owner data (for example `CODEOWNERS`) is not read |
| EI-0601 | Benchmark and thresholds | Partly | `bench/`, `npm run bench`, gates in CI, report in `docs/benchmark/`. Labels are the team's, not maintainers' |
| EI-0602 | Security and cost guardrails | Done | Input validation, rate limits, clone hardening, secret redaction, model input and output caps, Action permissions in `docs/github-action.md`. No webhooks, so nothing to verify there |
| EI-0603 | End-to-end release test | Done | `docs/release-checklist.md` |

## Not started, by decision

GitHub App, GitLab, Bitbucket, chat integrations, customer interviews and pricing (D-14, D-15). Calibrated risk percentages are refused until there is labelled outcome data (D-04).
