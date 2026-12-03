# Exit Interview — Product Blueprint

**Purpose:** A modular, implementation-oriented product specification for evolving Exit Interview from a Git-history explainer into an evidence-grounded engineering knowledge and change-protection product.

**Prepared:** 3 December 2026  
**Baseline:** The uploaded `project-overview.md` and `exit-interview-demo.mp4`.  
**Status:** Product/architecture recommendations, not an assertion that the proposed work already exists in the repository.

## The product in one sentence

**Exit Interview reconstructs why important code exists, surfaces evidence when a change may remove that behaviour, and helps teams preserve the knowledge behind their software.**

## The central product decision

Do not market this as an AI that predicts whether a deletion will cause a bug. Git history cannot prove future runtime behaviour. Build an **evidence-grounded change intelligence system**:

1. Trace changed or selected code to its history.
2. Retrieve the strongest available supporting context (commit, PR, review, issue, test and ownership signals).
3. Separate observable facts from interpretations and possible consequences.
4. Show evidence quality separately from change priority.
5. Recommend a human-verifiable next step.

This separation is the core trust contract. The model may summarize and connect evidence; deterministic code must control repository access, evidence references, risk rules, resource limits and output validation.

## What the uploaded overview says already exists

The existing baseline includes line tracing through `git log -L`, filtering noisy history, GitHub PR/review/issue evidence with disk caching, sentence-level citation verification, model and quote-only answer modes, contributor/knowledge-at-risk views, a Before-you-merge diff check, web app views, Listen, CLI, GitHub Action, MCP tools, Kiro specs/steering/hooks/powers and property-based tests. The overview reports 330 tests with 327 passed, 3 skipped by design, and zero `npm audit` vulnerabilities. Treat these as reported baseline results, not independently re-run results. See the uploaded project overview.

## How to use this folder

Read in this order:

| Order | File | Why it exists |
|---:|---|---|
| 1 | [00-product-strategy.md](00-product-strategy.md) | Defines the product and the trade-offs |
| 2 | [01-users-and-problems.md](01-users-and-problems.md) | Defines users, jobs and validation hypotheses |
| 3 | [02-product-requirements.md](02-product-requirements.md) | Defines product workflows and acceptance criteria |
| 4 | [03-evidence-model.md](03-evidence-model.md) | Defines what counts as evidence |
| 5 | [04-change-risk-engine.md](04-change-risk-engine.md) | Specifies the most important technical workflow |
| 6 | [05-ai-behavior-and-citations.md](05-ai-behavior-and-citations.md) | Constrains AI and citation behaviour |
| 7 | [06-reference-architecture.md](06-reference-architecture.md) | Shows how components should fit together |
| 8 | [07-ux-and-design-system.md](07-ux-and-design-system.md) | Defines the design direction |
| 9 | [08-security-and-privacy.md](08-security-and-privacy.md) | Defines trust boundaries and controls |
| 10 | [09-integrations-and-distribution.md](09-integrations-and-distribution.md) | Defines integration strategy |
| 11 | [10-roadmap-and-prioritization.md](10-roadmap-and-prioritization.md) | Keeps work sequenced and focused |
| 12 | [11-validation-and-test-plan.md](11-validation-and-test-plan.md) | Defines how to prove that it works |
| 13 | [12-metrics-and-commercial-model.md](12-metrics-and-commercial-model.md) | Defines value measures and possible services |
| 14 | [13-research-resources.md](13-research-resources.md) | Official technical and competitive references |
| 15 | [14-kiro-execution-guide.md](14-kiro-execution-guide.md) | Gives Kiro a disciplined implementation workflow |
| 16 | [15-kiroween-submission-playbook.md](15-kiroween-submission-playbook.md) | Connects the product story to judging |
| — | [DECISIONS.md](DECISIONS.md) | Records decisions and unresolved questions |

## How to adopt this in the repository

1. Copy this folder into the repository as `docs/product/blueprint/` (or keep it separate until the team agrees).
2. Ask Kiro to inspect the real codebase and map each proposed requirement to the current implementation before editing code.
3. Update documents where the actual architecture differs. Do not let the blueprint silently overwrite working implementation facts.
4. Implement one vertical slice at a time, with tests and a demo path.
5. Record accepted/rejected decisions in `DECISIONS.md`.

## Non-goals for the first product release

- Do not build a general-purpose code-writing agent.
- Do not auto-merge, auto-delete or autonomously rewrite code.
- Do not claim a calibrated probability of regression before outcome data exists.
- Do not build a complex multi-agent orchestration system before a single evidence pipeline is reliable.
- Do not add every requested integration at once.

## Current highest-priority product bet

Make **Before you merge** the signature workflow: it should produce a small number of explainable, high-value findings, each linked to the exact changed lines and original evidence. Explain and handover workflows should reuse the same evidence model rather than become separate AI products.
