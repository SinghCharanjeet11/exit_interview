---
inclusion: always
---

# Project structure

```
packages/core/src/
  types.ts       shared types: CommitInfo, Evidence, LineTrace, Ghost (a contributor), Answer
  git.ts         thin, safe wrappers around git (blame, log -L, log --numstat)
  noise.ts       decides whether a commit is noise (format, rename, merge, bump)
  trace.ts       line → meaningful commits
  links.ts       parse "fixes #12" style references out of text
  github.ts      GitHubClient: PRs for a commit, reviews, issues, with caching
  evidence.ts    builds the numbered evidence bundle (E1, E2, ...)
  prompt.ts      builds the prompt from a question + evidence
  llm.ts         OpenAI-compatible chat client
  verify.ts      removes any sentence that is not backed by real evidence
  ghosts.ts      contributor profiles, inactive detection, files at risk, candidate reviewers
  seance.ts      orchestration: askGhost() (explain one line)
  followup.ts    askFollowUp(): "Still unsure?" follow-ups on the same lines, stable source ids
  repo.ts        clone/update repositories into the local cache
  diff.ts        removed lines (base-side numbers) from `git diff -U0`
  change.ts      checkChange(): Before you merge, findings per writing commit, coverage
  risk.ts        fixed rules: priority, evidence quality, signals, unknowns, actions (RISK_POLICY)
  assess.ts      evidence quality and unknowns for an explanation
  redact.ts      secret redaction before anything is shown or sent
  refs.ts        safe ref names, GitHub blob links against the clone, compare ranges
  handover.ts    cited handover note for one contributor, no model
  markdown.ts    escaping for every Markdown we produce from untrusted text
  render.ts      answer and follow-up Markdown shared by the MCP server and the CLI
packages/core/test/   *.test.ts (unit) and *.prop.test.ts (property-based)

packages/mcp/src/server.ts   MCP tools: check_change, explain_line, follow_up, trace_line, files_at_risk, list_contributors, handover_note

apps/web/app/            Next.js routes: / (landing), /app, /api/*, legal pages
apps/web/app/api/*/route.ts   one route per endpoint, each a short list: rateLimit → validate → work
apps/web/lib/server/
  validate.ts    every input rule (repo slug, path, line, range, revision, PR, compare, feedback)
  guard.ts       rate limits, the global cap on git work, JSON body limits
  respond.ts     UserError, errorResponse(), ndjson() streaming
  engine.ts      repository, file, explain, follow-up, check, compare, handover and feedback operations
apps/web/lib/            client helpers (app-url.ts, use-speech.ts, recent.ts)
apps/web/components/     UI: app/ (workspace views), landing/ (marketing page)
apps/web/tests/
  unit/          Vitest, no server
  api/           Vitest against a running server (TEST_BASE_URL)
  e2e/           Playwright, desktop and phone; console errors fail a test
scripts/audit/run-all.ts   build, serve, run every suite, write docs/audit/website_test_results.json
```

## Naming
- Files: kebab-case. React components: PascalCase.
- Evidence ids are `E` + a 1-based index, stable for the lifetime of one answer.
- Test files mirror the source file name.
