# Product Decisions and Open Questions

Use this file as the decision log. Mark each item `Accepted`, `Rejected` or `Needs validation` with date and rationale.

## Proposed decisions

| ID | Decision | Status | Rationale |
|---|---|---|---|
| D-01 | Position Exit Interview as engineering history + change intelligence, not a generic AI code assistant | Proposed | Strongest defensible differentiation |
| D-02 | Keep Explain, Protect and Preserve on one evidence/provenance model | Proposed | Avoid duplicated retrieval and inconsistent citations |
| D-03 | Separate change priority from evidence quality | Proposed | Avoid false precision and misleading confidence |
| D-04 | Do not expose a numeric regression probability before calibration | Proposed | No validated outcome dataset yet |
| D-05 | Keep PR feedback advisory by default | Proposed | Reduce risk of blocking valid changes due to noisy findings |
| D-06 | Preserve graphite + amber and Geist; refine hierarchy before redesign | Proposed | Existing design is coherent and time is limited |
| D-07 | Keep AI read-only and non-agentic for first release | Proposed | Reduce security and trust risk |
| D-08 | Prioritize GitHub entry point and better change findings before new integrations | Proposed | Improves first-use and core loop |

## Questions requiring codebase inspection

1. What is the exact current package structure and where are the core use cases implemented?
2. Is `check_change` currently based on base SHA and old-line ranges, and how are rename/move cases handled?
3. What is the exact format and retention scope of the on-disk cache?
4. Which GitHub API endpoints are called and what token permissions are configured in the Action?
5. Are webhook signatures verified anywhere, or is current deployment Action-only?
6. Does the citation verifier validate semantic support or only the existence of source references?
7. How are model provider settings and secrets stored/deployed?
8. What is the current accessibility/performance baseline from the reported tests?
9. Does the app distinguish “inactive contributor” from “departed contributor” in UI and calculations?
10. Which Kiro specs/hooks/powers are actively used and which are demonstration-only?

## New decisions

Add rows here with: date, decision, alternatives considered, evidence, impact and owner.
