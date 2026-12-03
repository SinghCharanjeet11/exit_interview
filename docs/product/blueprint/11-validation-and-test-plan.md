# 11 — Validation, Test Strategy and Quality Gates

## 1. Test philosophy

Exit Interview's defining quality is **correct provenance and useful restraint**. Tests must check not only that a response renders, but that it traces the correct revision, cites the right source, avoids invented explanations and does not flood reviewers with noise.

The uploaded overview reports 330 tests (327 passed, 3 intentionally skipped) across engine, web, API, browser, accessibility and performance suites. Treat this as the baseline report and preserve its coverage while adding the cases below.

## 2. Test layers

### Unit tests

- Diff hunk parser and old-line coordinate mapping.
- Rename/copy path mapping.
- Git trace output normalization.
- Evidence quality rules.
- Priority tier rule engine.
- Deduplication/grouping.
- Claim-to-evidence validator.
- URL parser for Open from GitHub.
- Cache-key tenant/revision isolation.

### Integration tests

- Real temporary Git repositories with constructed histories.
- GitHub API fixtures for PR/review/issue relationships.
- Model adapter invalid JSON/timeouts/provider errors.
- GitHub Action comment create/update idempotency.
- MCP tool schemas and authorization enforcement.

### Browser tests

- First-time repository flow.
- Explain line → evidence panel → source link.
- Before-you-merge findings and empty/partial states.
- Knowledge at risk → handover preview.
- Keyboard navigation, responsive layouts and reduced motion.

### Security tests

See `08-security-and-privacy.md`; include prompt injection and repository URL/path attacks.

## 3. Curated benchmark dataset

Build a small versioned benchmark of at least 30 scenarios to start:

- 10 positive examples: historical bug/security/compatibility changes whose removal should prompt review.
- 10 negative examples: harmless refactors, formatting, dead code with clear replacement, test-only cleanup, etc.
- 5 ambiguous examples: rationale exists but current applicability is unclear.
- 5 history-limited examples: shallow history, missing PR, copied/moved code or inaccessible discussion.

For each scenario, capture:
- Repository snapshot and base/head SHAs.
- Human maintainer/reviewer label.
- Relevant evidence sources.
- Expected priority range and why.
- Expected evidence quality.
- False-positive/false-negative notes.

Use public repositories only when license and usage constraints are respected; do not include private customer code in a public benchmark.

## 4. Quality metrics and proposed gates

Targets below are proposed internal gates; they are not current measured performance.

| Metric | Initial target / gate | Why |
|---|---:|---|
| Citation ID validity | 100% | No dangling citations |
| Unsupported factual claims in benchmark | 0 critical; investigate every occurrence | Trust baseline |
| High-priority finding precision | ≥ 80% on curated benchmark before broad rollout | Keep strongest warnings useful |
| Duplicate findings | < 5% after grouping | Reduce review noise |
| Partial scan transparency | 100% of partial scans visibly labeled | Prevent false reassurance |
| No-key mode parity for source facts | 100% of factual source metadata preserved | Model remains optional |
| Critical security tests | 100% pass | Release gate |

Precision should be measured with human labels. Do not optimize recall by emitting every historical change as a warning.

## 5. User evaluation

Ask maintainers to rate each finding:

- Useful: I would investigate this.
- Noisy: historically true but not relevant to this change.
- Incorrect: source or interpretation is wrong.
- Missing: an important piece of context was not found.

Track the reason, not only the thumbs-up count. Review false positives weekly during pilot.

## 6. Release checklist

- All unit/integration/browser tests pass or intentional skips are documented.
- Benchmark report includes precision and missed cases.
- No critical/high security issue remains open.
- GitHub permissions and fork behaviour are documented.
- Partial results and history limitations are visible.
- Model key optional and spend capped.
- Privacy/AI disclosure and retention pages match actual behaviour.
- Demo path works from a clean browser/account.
