# Design: Model-written answers, status and a terminal command

## Status (Req 1, 2)
- `apps/web/app/api/status/route.ts`: `GET` only. `rateLimit(req, "read")`, then read
  `llmConfigFromEnv()` from `@exit-interview/core` and `process.env.GITHUB_TOKEN`.
  Respond with `{ model: { configured, name }, github: { token } }`, where `name` is
  `LLM_MODEL` only. Errors go through `errorResponse` from `lib/server/respond.ts`.
- `apps/web/components/app/ModeChip.tsx`: fetches `/api/status` once on mount, renders
  nothing until it has an answer or when the request fails. Placed in the app top bar
  (`ExplainApp.tsx`, inside `.app-bar-end`, before "Copy link"). Hidden below 900 px wide.
- Styles in `apps/web/app/app/app.css` using existing tokens (`--raised`, `--line`,
  `--muted`, `--amber-text`). No new colours.

## Terminal command (Req 3)
- `scripts/why.ts`, run with `tsx`; root `package.json` script `"why": "tsx scripts/why.ts"`.
- Parse argv by hand (no new dependency). Resolve the repository with `resolveRepo` (clone
  into `.exit-interview-cache` or use a local path), build a `GitHubClient` when the repository
  is on GitHub (token from `GITHUB_TOKEN`), call `askGhost` with `llmConfigFromEnv()` and
  `OPT_OUT_LIST` as `extraIgnore`.
- Text output: the line, "Written by … in …", each sentence followed by `[E1][E2]`, then
  "Sources" with `E1  kind  author  date  url`, then the mode line used by the MCP server.
- Exit codes: 0 answered (including a "history doesn't explain this line" answer), 1 tracing
  failed, 2 usage error.

## Tests (Req 4)
- `packages/core/test/seance.model.test.ts`: reuse the temp-repo pattern from
  `trace.test.ts` (a commit "Retry upstream calls three times … Fixes #42"). Pass `llm` with a
  `fetchImpl` stub that returns a chat-completions body whose `content` is the JSON answer.
  Cases: valid answer (4.1), unknown citation removed (4.2), invalid JSON and fully-removed
  answer fall back to `extractive` (4.3). No GitHub client (`gh: null`), so no network (4.4).
- `apps/web/tests/api/status.test.ts`: 200 with the right shape, no key-like strings in the body
  (e.g. nothing matching the configured key, nothing starting `sk-`, `AIza`, `ghp_`), POST → 405.
- `apps/web/tests/e2e/app.spec.ts`: the chip is visible on desktop with one of the two labels.

## Notes for the implementer
- Follow `.kiro/steering/citations.md`: the model only ever sees the evidence bundle, and its
  output always passes `verifyAnswer`.
- The `citation-guard` hook fires if `prompt.ts`, `verify.ts` or `seance.ts` change; this spec
  should not need to change them.
