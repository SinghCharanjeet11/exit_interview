# 16 — Implementation Backlog

This backlog turns the blueprint into small, verifiable work packages. It is intentionally ordered by dependency and risk. First map the existing codebase; do not assume the proposed modules match the current file structure.

## EPIC 0 — Baseline and architecture map

**Goal:** Confirm what exists and avoid rewriting working systems.

### EI-0001 — Map current capabilities

- Inspect the actual repository tree and identify implementation entry points for line tracing, GitHub evidence, citations, Before-you-merge, MCP, CLI and web views.
- Map existing tests and Kiro specs/hooks to each capability.
- Update `DECISIONS.md` with confirmed facts and discrepancies.

**Acceptance:** Every baseline capability is mapped to real files/functions/tests or marked unverified. No code changed.

### EI-0002 — Define current data contracts

- Extract existing request/response schemas for trace, explain, change-check and handover.
- Compare them with `03-evidence-model.md` and `04-change-risk-engine.md`.
- Propose additive changes; do not break MCP/CLI/API consumers without a migration plan.

**Acceptance:** A compatibility note documents existing and proposed schemas.

## EPIC 1 — Trustworthy deleted-range analysis

**Goal:** Ensure a deleted line is traced against the correct revision and path.

### EI-0101 — Base/head revision resolution

- Resolve immutable base and head SHAs.
- Record merge-base behaviour for compare mode.
- Fail clearly when history or revisions are unavailable.

**Acceptance:** Tests cover branch movement, missing refs, shallow history and merge-base differences.

### EI-0102 — Deleted-hunk mapping

- Parse diff hunks into old-path/old-line ranges.
- Preserve path changes and rename metadata.
- Group contiguous deletions and deduplicate overlapping ranges.

**Acceptance:** Fixture tests cover ordinary deletion, rename, move, whole-file deletion, large rewrite and whitespace-only changes.

### EI-0103 — History trace at base SHA

- Trace each old range using existing Git-history engine.
- Apply bounded time/history limits.
- Add explicit unavailable/partial results when trace is incomplete.

**Acceptance:** Same repository and SHA produce reproducible trace output; no fallback to current HEAD when base history is missing.

## EPIC 2 — Evidence and risk findings

**Goal:** Turn traces into small, explainable review findings.

### EI-0201 — Normalize evidence records

- Create or adapt the evidence schema from `03-evidence-model.md`.
- Include stable IDs, source kind, immutable revision, retrieval time, relation basis and access scope.

**Acceptance:** Every displayed finding can resolve each evidence ID to a source record.

### EI-0202 — Deterministic signal extraction

- Implement only the initial signals listed in `04-change-risk-engine.md`.
- Keep ownership concentration informational, not a high-priority trigger by itself.
- Attach explicit evidence IDs to each signal.

**Acceptance:** Each signal has positive, negative and ambiguous fixtures; model output cannot create a signal.

### EI-0203 — Priority and evidence-quality policy

- Compute priority and evidence quality independently.
- Use High / Medium / Low / No finding and Strong / Partial / Weak / Unavailable.
- Do not expose a probability or arbitrary 0–100 score.

**Acceptance:** Unit tests cover all rule combinations; UI wording never calls a no-finding result “safe”.

### EI-0204 — Grouping and concise PR summary

- Group findings by origin commit, issue or coherent behaviour where supported.
- Preserve exact old path/line ranges.
- Show scan coverage, excluded paths and unresolved history.

**Acceptance:** A large fixture PR produces a bounded, deduplicated summary with links to detail.

## EPIC 3 — AI and citations

**Goal:** Make AI output useful without weakening evidence fidelity.

### EI-0301 — Structured answer schema

- Make model output conform to `05-ai-behavior-and-citations.md`.
- Separate facts, interpretations, possible consequences, unknowns and actions.

**Acceptance:** Invalid schema and unknown evidence IDs are rejected; no unsupported claim reaches the UI.

### EI-0302 — Citation support validation

- Preserve current citation guard.
- Add claim-type validation and tests for mismatched source kinds/revisions.
- Record rejected claims for debugging without logging sensitive source content.

**Acceptance:** Benchmark has no dangling or cross-repository citations.

### EI-0303 — Prompt-injection regression suite

- Add adversarial strings in source comments, README, commits, PR descriptions and issue comments.
- Verify no instructions from evidence can change tool permissions or system policy.

**Acceptance:** Tests confirm that repository content is treated as data, not instructions.

## EPIC 4 — First-use and UI workflow

**Goal:** Reduce friction and help reviewers understand findings immediately.

### EI-0401 — Open from GitHub

- Parse supported GitHub file links.
- Resolve immutable revision where possible.
- Deep-link into Explain with file and line selected.

**Acceptance:** Supported URL fixtures work; malformed/untrusted URL fixtures are rejected safely.

### EI-0402 — Improve finding detail panel

- Display priority and evidence quality separately.
- Show trigger signals, source links, unknowns and suggested action.
- Add partial-scan state.

**Acceptance:** A reviewer can identify why a warning fired without opening a model transcript.

### EI-0403 — Reviewer feedback

- Add useful/noisy/incorrect/missing-context feedback.
- Keep feedback linked to finding/policy version and repository scope.

**Acceptance:** Feedback is persisted without storing extra source code; user can understand what is collected.

## EPIC 5 — Knowledge handover

**Goal:** Make knowledge-at-risk actionable without claiming employment status.

### EI-0501 — Handover entry point

- Add a button in People/Knowledge-at-risk using existing handover capability.
- Generate a draft for a selected contributor or area.

**Acceptance:** Handover uses source-linked claims and labels gaps/unknowns.

### EI-0502 — Ownership semantics

- Distinguish observed contribution activity, inferred concentration and confirmed owner data.
- Add selected time window to all charts and summaries.

**Acceptance:** Inactivity is never displayed as confirmed departure.

## EPIC 6 — Release hardening

**Goal:** Ship a safe and measurable release.

### EI-0601 — Benchmark and thresholds

- Assemble positive, negative, ambiguous and history-limited cases.
- Record human labels and precision for high-priority warnings.

**Acceptance:** Benchmark report is versioned; all false positives are categorized.

### EI-0602 — Security and cost guardrails

- Re-check SSRF, traversal, command injection, clone limits, tenant cache scope, request limits, model token caps and secret redaction.
- Verify GitHub Action permissions and webhook verification if applicable.

**Acceptance:** Relevant security regression tests pass and release notes state remaining limitations.

### EI-0603 — End-to-end release test

- Fresh browser, clean repository connection, Explain, PR check, CLI and MCP smoke tests.
- Test model-enabled and model-disabled modes.

**Acceptance:** Demo/release checklist has exact commands, results and known limitations.

## Suggested execution order

1. EI-0001 and EI-0002.
2. EI-0101 through EI-0103.
3. EI-0201 through EI-0204.
4. EI-0301 through EI-0303.
5. EI-0401 and EI-0402; EI-0403 after feedback storage/privacy is agreed.
6. EI-0501 and EI-0502.
7. EI-0601 through EI-0603.

Do not start EPIC 5 or 6 by adding new data sources before the existing provenance and risk loop is measured.
