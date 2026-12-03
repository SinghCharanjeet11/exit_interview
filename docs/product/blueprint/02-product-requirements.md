# 02 — Product Requirements

## 1. Scope model

Use three labels throughout implementation planning:

- **Baseline:** reported as already implemented in the uploaded project overview; re-verify in code before changing.
- **Next:** recommended product improvements that reuse current architecture.
- **Later:** valuable but not needed to validate the core promise.

## 2. Workflow A — Explain a line (Baseline, refine)

### User flow

1. User connects or selects a repository and revision.
2. User selects a line (or supplies file + line through CLI/MCP).
3. Engine traces the line at the selected revision.
4. Engine retrieves related commit metadata and available GitHub discussions.
5. The answer is produced in model mode or quote-only mode.
6. Every factual claim points to an evidence record.

### Required output

- Repository and revision context.
- File path and selected line/range.
- Origin commit(s), author, date and summary where available.
- Related PR/issue/review links where linked and accessible.
- “What the evidence says” separate from “Interpretation”.
- Evidence quality: Strong / Partial / Weak / Unavailable.
- Clear missing-data message.

### Acceptance criteria

- The answer is reproducible for the same repository revision and evidence snapshot.
- A user can open every displayed source.
- Unsupported factual claims are removed or rewritten as uncertainty.
- No-key mode remains useful.
- Deleted/moved/renamed code does not silently produce a misleading attribution.

## 3. Workflow B — Before you merge (Signature workflow)

### User flow

1. Receive base revision, head revision and diff.
2. Identify removed or materially replaced code.
3. Map removed ranges to the base revision.
4. Trace those ranges and retrieve related evidence.
5. Apply deterministic risk-signal rules.
6. Produce a concise summary and individual findings.
7. Publish advisory feedback through the existing GitHub Action; future GitHub App may publish Checks annotations.

### Finding content

- File and old line range.
- Short removed-code excerpt (bounded; avoid leaking secrets).
- Reason the code appears historically important.
- Evidence links and evidence quality.
- Change-priority tier and exact trigger(s).
- What is unknown.
- Suggested verification action (e.g., inspect issue, retain guard, add regression test, ask owner).

### Acceptance criteria

- No finding is created solely because code is old or written by a departed contributor.
- The finding is linked to the correct base revision and old lines.
- A clean diff produces a useful “no historical warning found” result, not a false green claim that the change is safe.
- Duplicate line warnings are grouped into coherent findings.
- Default behaviour is advisory; no automatic merge block.
- The report includes scan coverage and skipped items.

## 4. Workflow C — Knowledge at risk / People (Baseline, make actionable)

### Required data

- Contributors and observed activity.
- Files/areas associated with each contributor.
- Last observed contribution date.
- Whether the contributor is actually marked as departed (only if source supports it); otherwise label “inactive” or “not recently observed”.
- Evidence basis for ownership estimates.

### Next actions

- Generate a cited handover note for a selected contributor or area.
- Suggest a secondary reviewer based on contribution history, clearly labeled as a candidate, not a confirmed expert.
- Identify knowledge gaps: files with no linked PR discussion, thin tests, or single-contributor history.

### Acceptance criteria

- Do not infer employment status from commit inactivity.
- Display the period and data scope used for contributor/ownership metrics.
- Avoid presenting bus factor as a precise prediction of outage or delivery risk.
- Handover claims must cite repository evidence and label unknowns.

## 5. Next thin-slice features

### P0 — Open directly from GitHub

Given a supported GitHub file/line URL, route into Explain with repository, revision, path and line preselected. Preserve a safe allowlist for accepted GitHub URL formats. If parsing fails, show a clear manual fallback.

### P1 — Range/function explanation

Extend the current line tracer to a selected line range or function. Reuse the same evidence model and citation verifier. Do not introduce a separate answer pipeline.

### P1 — Handover note in the web app

Expose existing cited handover capability from the People view. Start with a generated markdown document and explicit source links; no automatic Slack/email send in v1.

### P2 — Compare-link / commit-range support

Support `base...head` after pull-request mode is stable. Handle merge-base resolution explicitly.

## 6. Explicit non-functional requirements

- Timeouts and resource limits on clones, Git commands, API calls and model calls.
- Deterministic handling for invalid refs, missing history and inaccessible GitHub data.
- No arbitrary shell execution from user-supplied repository inputs.
- Cache keys scoped by repository, revision, tenant/identity and permission context.
- Observability for failures and latency without logging source contents or secrets by default.
- Mobile layout remains usable, but desktop is the primary code-review workspace.
