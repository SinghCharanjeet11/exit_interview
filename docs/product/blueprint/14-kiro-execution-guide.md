# 14 — Kiro Execution Guide

## 1. Purpose

Use this blueprint as product context for Kiro, but do not ask Kiro to implement every document in one run. First map the existing code, then propose a minimal change plan, then implement one independently testable slice.

## 2. First Kiro task — repository reality check

Paste this instruction into Kiro:

> Read `docs/product/blueprint/` and inspect the existing repository. Do not modify code yet. Produce a gap analysis mapping every requirement to: (a) already implemented, (b) partially implemented, (c) missing, or (d) conflicting with current architecture. For every claim, cite concrete file paths, functions, tests or configuration. Identify the current domain boundaries and data flow for line tracing, GitHub evidence retrieval, citation verification, Before-you-merge, MCP, CLI and the web app. Flag any assumptions in the blueprint that the code does not support. Then recommend the smallest implementation sequence with test cases, risks and rollback plan. Do not create new packages or dependencies unless necessary.

## 3. Kiro spec sequence

Create/update focused specs only after the gap analysis:

1. `risk-finding-contract` — finding schema, separate priority/evidence quality, no false-safe state.
2. `deleted-range-mapping` — base SHA, diff parsing, renames/moves, edge cases.
3. `evidence-provenance` — normalized evidence records and claim mapping.
4. `github-deep-link` — safe GitHub URL parsing and preselected Explain state.
5. `handover-ui` — People view action using existing cited capability.

Avoid creating a large spec for a future graph or multi-agent system before the core loop is validated.

## 4. Steering files to keep aligned

Check current `.kiro/steering/` before adding duplicates. Suggested content areas:

- Product principles: evidence-first, risk is not certainty, no automatic actions.
- Architecture: one core engine and thin adapters.
- Security: untrusted repository content, least privilege, no shell interpolation.
- UX: graphite/amber tokens, accessible status labels, low-noise warnings.
- Testing: every evidence/risk change requires benchmark fixtures and claim-verification tests.

Use existing steering files if they already cover these rules. Avoid duplicating contradictory guidance.

## 5. Hook recommendations

The overview reports core tests on save, citation guard, build diary and fence-check. Preserve them. Add only if needed:

- Pre-implementation check: require an accepted spec and relevant tests for changes to risk rules.
- Post-task verification: run focused core tests, then full required suite for integration changes.
- Evidence schema guard: validate generated fixtures/JSON schemas.

Do not run a full expensive repository scan on every file save if it slows development. Use targeted hooks and a deliberate full-validation workflow.

## 6. MCP and powers

Keep MCP tools read-only. Make the tool descriptions precise about repository/revision requirements and returned evidence. Use Kiro powers/skills as workflow wrappers over existing MCP tools, not as a parallel implementation of business logic.

## 7. Implementation discipline

For each change:

1. Read relevant spec and current files.
2. State the exact files to modify.
3. Add tests before or alongside implementation.
4. Implement the smallest vertical slice.
5. Run focused tests and type/lint checks.
6. Run the appropriate broader regression suite.
7. Inspect the browser/CLI/MCP behaviour that the change affects.
8. Update docs and record evidence in `DECISIONS.md`.
9. Do not claim a task is complete unless the commands were actually run and results recorded.

## 8. Prompt template for a focused task

> Implement only [one requirement] from the blueprint. First inspect the existing implementation and identify the smallest safe change. Preserve public APIs unless the spec requires otherwise. Add tests for the happy path, missing history, invalid input, permission failure and resource limits as applicable. Do not add unrelated features, new dependencies or UI restyling. Run the relevant tests and report exact commands/results, files changed, known limitations and any blueprint assumptions that proved false.
