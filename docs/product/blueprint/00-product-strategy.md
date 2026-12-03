# 00 — Product Strategy

## 1. Product definition

Exit Interview is an **engineering-history and change-intelligence tool**. It reconstructs the intent behind code by connecting current code to the commits, pull requests, reviews, issues and tests that shaped it. It uses that history to flag changes that deserve human attention and to preserve knowledge that may otherwise be difficult to recover.

### Positioning

> **The history behind your code, before it becomes a production surprise.**

Supporting line:

> Understand why code exists. Protect important behaviour during change. Preserve the knowledge behind the codebase.

Do not position the product as “Git blame with AI”, “another code chatbot”, or “an AI bug predictor”. Those descriptions either undersell the value or promise more certainty than the data can support.

## 2. Three product pillars

| Pillar | User question | Existing capability to reuse | Desired outcome |
|---|---|---|---|
| Explain | “Why does this code exist?” | Line trace, commit and GitHub evidence, cited answers | Faster understanding of unfamiliar code |
| Protect | “What historical behaviour might this change remove?” | Before-you-merge diff tracing, GitHub Action | Fewer overlooked historical constraints |
| Preserve | “What knowledge becomes hard to find when someone leaves?” | Contributors, knowledge-at-risk, bus factor | Faster handover and reduced knowledge concentration |

All three pillars must use the same evidence and provenance layer. Do not create three independent data pipelines.

## 3. Core user promise

For a selected line or proposed deletion, Exit Interview will:

1. Identify the most relevant historical change(s), where history is available.
2. Retrieve related discussion and artifacts where permissions and links allow.
3. Show exactly which facts are supported by which sources.
4. State what is unknown or unavailable.
5. Explain why the change may deserve review and suggest a next action.

The product does **not** promise that every line has a meaningful reason, that Git history captures all design intent, or that a warning proves a future defect.

## 4. Ideal customer profile — hypothesis to validate

**Initial ICP:** software teams maintaining mature repositories where contributor turnover, historical fixes, complex integrations or production-sensitive behaviour make code archaeology expensive.

Likely early adopters:

- Engineering managers responsible for legacy or business-critical repositories.
- Staff/senior engineers who review changes in unfamiliar modules.
- Maintainers of long-lived open-source projects.
- Teams onboarding engineers into repositories with sparse documentation.

Do not start by targeting every developer or every repository type. Validate the mature-repository / high-change-cost segment first.

## 5. Product principles

1. **Evidence before eloquence.** A modest, supported answer is better than a fluent guess.
2. **Risk is not certainty.** Phrase findings as review signals, not predictions or accusations.
3. **Show the source, not just a citation badge.** Let users open the commit, PR, review or issue.
4. **Useful without a model key.** Core tracing and structured evidence must work in quote-only mode.
5. **One engine, multiple surfaces.** Web, CLI, MCP and GitHub integrations call the same core services.
6. **Human control.** No automatic code edits, merges or blocking decisions by default.
7. **Least data and least privilege.** Read only what the task needs and make retention explicit.
8. **Fast to first value.** A new user should see an evidence-backed result after supplying one repository and one line/PR.

## 6. What makes it distinctive

Existing tools already offer blame/history, code search, codebase chat and general PR review. Exit Interview must differentiate through the combination of:

- Line/range provenance reconstructed from Git history.
- Related PR/review/issue evidence attached to the code's origin.
- Deletion-focused change checks that connect removed code to its historical rationale.
- Explicit evidence quality and claim-level source validation.
- Knowledge handover built from the same provenance graph.

The differentiator is not the use of AI alone. It is the **evidence workflow and its integration into change review**.

## 7. Product trade-offs

| Decision | Preferred choice | Reason |
|---|---|---|
| Risk display | Ordinal priority + explicit triggers | Avoid fake precision |
| Model role | Summarize/compare retrieved evidence | Keep decisions inspectable |
| Default PR behaviour | Advisory comments/check summary | Avoid blocking good work on noisy signals |
| First platform | GitHub | Existing implementation already integrates it |
| First data mode | Public repos + explicitly configured access | Keep current scope manageable |
| Multi-agent AI | Defer | Reliability matters more than orchestration count |
| Design | Refine graphite + amber | Preserve existing visual identity and reduce regression |

## 8. Success statement

Exit Interview succeeds when developers regularly use it to answer “why does this exist?” and reviewers find a small number of genuinely useful historical warnings they would otherwise have missed. Page views, AI response count and number of detected lines are not success by themselves.
