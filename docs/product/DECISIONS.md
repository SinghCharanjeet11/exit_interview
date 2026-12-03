# Product decisions

Decisions taken while working through the product blueprint (3 Dec 2026). Each row records
what was chosen, what else was considered, and why. Specs live in `.kiro/specs/`.

| ID | Decision | Status | Alternatives considered | Why |
|---|---|---|---|---|
| D-01 | Position as engineering history and change intelligence, not a code assistant | Accepted | "AI code explainer", "bug predictor" | The evidence workflow is what is new; prediction can't be backed by data |
| D-02 | Explain, Before you merge and Handover share one evidence layer | Accepted | Separate pipelines per surface | One set of rules, one verifier, consistent citations |
| D-03 | Priority and evidence quality are separate labels | Accepted | One combined confidence number | A serious change with thin evidence must not be hidden, and the reverse |
| D-04 | No numeric risk score or probability | Accepted | 0–100 score | There is no labelled outcome data to calibrate it |
| D-05 | PR feedback stays advisory | Accepted | Failing the check on High findings | Noisy blocks get a tool uninstalled |
| D-06 | Keep graphite + amber and Geist; refine hierarchy only | Accepted | New palette (Manrope etc.) | The design is coherent; a redesign risks regressions |
| D-07 | The model is read-only and has no tools | Accepted | Agentic model with git access | Smaller attack surface; deterministic code owns access |
| D-08 | GitHub entry point and better findings come before new integrations | Accepted | GitLab, Slack, VS Code first | Improves the first minute and the core loop |
| D-09 | "Inactive (no commit in 180 days)" instead of "Left" | Accepted | Keep "Left" with a footnote | Commit history can't show employment |
| D-10 | Signals come only from data that was read, and word matches are called "mentions" | Accepted | Model-classified signals | A reviewer can check every signal against its link |
| D-11 | Handover notes are built without a model | Accepted | Model-written note | Every line links to a commit or issue; nothing to verify away |
| D-12 | Feedback stores verdict, commit and policy version only | Accepted | Store full findings, IP for abuse control | Least data; rate limits handle abuse |
| D-13 | Benchmark labels are written by the team and say so | Accepted | Present them as maintainer labels | Honesty; maintainer labelling is the next step |
| D-14 | No GitHub App, GitLab, Bitbucket or chat integrations yet | Deferred | Build the GitHub App now | Needs account registration and a public URL; the Action covers the workflow today |
| D-15 | No customer interviews or pricing in the codebase | Deferred | – | Product work after the hackathon, plan in `docs/product/blueprint/01-users-and-problems.md` |
| D-16 | Follow-up questions are evidence-bound and limited to the same lines, not an open-ended agent | Accepted | A general chat agent with tools | Multi-turn chats lose accuracy, agents reading repository text get hijacked, and general chat is what Copilot and Unblocked already do. See `follow-up-research.md` |

## Answers to the blueprint's open questions

| # | Question | Answer (from the code) |
|---|---|---|
| 1 | Package structure | `packages/core` (engine), `packages/mcp` (MCP server), `apps/web` (Next.js), `scripts/` (CLI, PR check, demo data, benchmark), `power/` (Kiro power) |
| 2 | Base SHA and renames in `check_change` | Removed lines are blamed and traced at the base SHA; PRs use the merge base. Renames are detected explicitly (`--find-renames`) and removed lines keep the base path. |
| 3 | Cache | Clones on disk (LRU, at most 40 repositories) and GitHub responses on disk, keyed by URL. Public repositories only, so there is no permission scope to mix. |
| 4 | Action token permissions | `contents: read`, `pull-requests: write`. Fork PRs get a read-only token; the comment then falls back to the job summary. |
| 5 | Webhooks | None. Action only, so there is nothing to sign. |
| 6 | Semantic citation check | IDs, exact quotes and claim types (authorship needs a commit, review claims need a review). Meaning beyond that is not checked. |
| 7 | Model settings | `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` env vars on the server; `/api/status` shows the mode, never the key. |
| 8 | Accessibility and performance baseline | See `docs/audit/HACKATHON_WEBSITE_AUDIT_REPORT.md`. |
| 9 | Inactive vs departed | Now "inactive", with the window shown (D-09). |
| 10 | Kiro usage | Specs, steering, hooks, MCP and the power are in `.kiro/` and `power/`. |
