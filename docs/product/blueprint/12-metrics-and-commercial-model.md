# 12 — Product Metrics and Commercial Model

## 1. North-star metric

**Verified historical context used in a real engineering decision.**

This is more meaningful than number of AI answers or number of lines traced. Count only events where a user opens evidence, copies/shares a cited explanation, acts on a warning or uses a handover output.

## 2. Product metrics

| Area | Metric | Interpretation |
|---|---|---|
| Activation | Time from repository entry to first cited answer | Setup friction |
| Explain | Share of answers with source links opened | Evidence utility |
| Protect | High-priority finding precision | Warning quality |
| Protect | Reviewer feedback: useful/noisy/incorrect | Trust and noise |
| Preserve | Handover reports reviewed or edited | Workflow adoption |
| Reliability | Partial scans and trace failures | Data/architecture health |
| Cost | Model cost per completed analysis | Sustainability |
| Retention | Repositories with repeat use over 4 weeks | Recurring value |

Do not use “number of warnings” as a success metric; that encourages noisy output.

## 3. Outcome measures to test with customers

- Time to explain an unfamiliar line/module.
- Time to find the original bug report or PR rationale.
- Number of meaningful historical warnings surfaced before merge.
- Time to prepare a contributor handover.
- Number of onboarding questions answered with cited evidence.

Measure a baseline before claiming percentage time savings.

## 4. Potential customer services

### Repository onboarding audit

A time-boxed analysis of selected repositories that identifies:
- Areas with concentrated contribution history.
- Important fixes with weak documentation.
- High-value historical decisions.
- Candidate handover topics.

Deliverable: cited report + prioritized follow-up recommendations.

### Engineering knowledge handover

A guided process to prepare handover packs for a contributor or system area. Exit Interview generates evidence-backed first drafts; a human owner reviews and signs off.

### Change-risk pilot

Run the PR check in advisory mode for a limited set of repositories, then review precision/noise with maintainers.

These services can validate demand before building a complex enterprise product.

## 5. Commercial hypotheses

Potential packaging:
- Free / open-source: public repository explain and local CLI.
- Team: private repositories, PR checks, shared handovers and feedback dashboard.
- Enterprise: self-hosted/VPC, SSO, audit logs, policy controls and provider/retention configuration.

Do not set prices until interviews reveal repository count, PR volume, security requirements and the cost of the pain. Consider pricing by active repositories or team seats only after cost modelling.

## 6. Trust and adoption risks

- A single incorrect high-priority warning can damage trust disproportionately.
- Repository privacy concerns can block adoption even if the product is technically strong.
- Existing tools may already cover basic line history; the value must be the connected historical rationale and review workflow.
- Engineering teams will disable noisy checks. Quality and transparent control matter more than broad feature count.
