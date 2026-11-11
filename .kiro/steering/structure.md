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
  ghosts.ts      contributor profiles, departed detection, files at risk
  seance.ts      orchestration: askGhost() (explain one line)
  repo.ts        clone/update repositories into the local cache
packages/core/test/   *.test.ts (unit) and *.prop.test.ts (property-based)

packages/mcp/src/server.ts   MCP tools: explain_line, trace_line, files_at_risk, list_contributors

apps/web/app/            Next.js routes: / (landing), /app, /api/*
apps/web/components/     UI components; 3D scenes live in components/three/
```

## Naming
- Files: kebab-case. React components: PascalCase.
- Evidence ids are `E` + a 1-based index, stable for the lifetime of one answer.
- Test files mirror the source file name.
