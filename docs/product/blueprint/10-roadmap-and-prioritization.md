# 10 — Roadmap and Prioritization

## 1. Prioritization rule

Prioritize work by:

- User value: does it help a reviewer recover important intent or avoid missed context?
- Evidence reliability: can we support the feature with the data available?
- Reuse: does it strengthen the shared engine or create a separate subsystem?
- Cost/risk: can it be delivered without destabilizing working flows?

Do not prioritize by novelty, AI complexity, UI animation count or number of integrations.

## 2. Stage 0 — Stabilize current submission/product baseline

- Deploy and smoke-test the existing app.
- Verify the current repository, README, license and setup instructions.
- Capture actual Kiro specs/steering/hooks/MCP usage as it exists.
- Finish the demo and public submission artifacts.
- Re-run the test/build/security checks that are part of the release gate.

This stage is time-sensitive and takes precedence over adding new product surfaces.

## 3. Stage 1 — Make the core loop exceptional

1. Open from GitHub URL into Explain.
2. Improve Before-you-merge finding structure and scan coverage reporting.
3. Add separate evidence-quality label and transparent trigger list.
4. Improve grouping/deduplication so reviewers see fewer, better findings.
5. Add user feedback on warnings: useful / noisy / incorrect / missing evidence.

Exit condition: a maintainer can understand and verify a finding in under a minute, and benchmark precision is acceptable.

## 4. Stage 2 — Make knowledge actionable

1. Add Handover action in People view.
2. Generate a cited report by contributor or code area.
3. Add “candidate reviewer” recommendations with explicit contribution window and caveat.
4. Add a freshness indicator when historical rationale may no longer apply.

Exit condition: a team can use the output for a real handover/onboarding task and correct it easily.

## 5. Stage 3 — Deeper intelligence

- Function/range explanations.
- Related test and call-site context.
- Incident-to-code integration (Sentry pilot).
- Knowledge graph visualization if discovery sessions show it helps users answer a real question.
- Calibrated risk scoring only if a labeled historical outcome dataset exists.

## 6. Stage 4 — Distribution and enterprise

- GitHub App for native Checks and event-driven processing.
- VS Code/Kiro extension.
- GitLab and Bitbucket.
- SSO, audit controls and self-hosted deployment.

## 7. Explicit defer list

- Multi-agent orchestration.
- Automatic code modification or merge blocking.
- Decorative 3D dashboard rebuild.
- Full knowledge graph before validating user need.
- Slack/Jira/Sentry all at once.
- Public marketplace and broad multi-host support.

## 8. Feature decision template

Before accepting a feature, answer:

1. Which user job does it improve?
2. What evidence can it use?
3. Which current component can it reuse?
4. What is the smallest demoable slice?
5. What new failure/security mode does it introduce?
6. How will success be measured?
7. What will we stop doing to make room for it?

A feature without a measurable user job should remain an idea, not enter the sprint.
