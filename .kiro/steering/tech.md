---
inclusion: always
---

# Tech stack and conventions

## Stack
- **Language:** TypeScript (strict), ESM everywhere, Node.js 20+.
- **Monorepo:** npm workspaces. `packages/core`, `packages/mcp`, `apps/web`.
- **Core engine:** no framework. Talks to `git` through `execFile` (never a shell string)
  and to GitHub through `fetch`.
- **Tests:** Vitest for unit/integration, fast-check for property-based tests.
- **Web:** Next.js (App Router), Tailwind CSS, React Three Fiber for 3D, Motion for UI
  animation.
- **LLM:** any OpenAI-compatible chat-completions endpoint configured with
  `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`. Never hard-code a vendor.
- **MCP:** `@modelcontextprotocol/sdk`, stdio transport.

## Rules
- Pass user-controlled values (paths, refs, line numbers) to git as separate argv
  entries. Validate file paths stay inside the repo directory.
- Every network call to GitHub goes through `GitHubClient` so caching and rate-limit
  handling live in one place.
- The LLM never sees anything that is not in the evidence bundle, and its output is
  always passed through `verifyAnswer` before it reaches a user.
- Pure functions for anything that can be property-tested (noise detection, issue-link
  parsing, citation verification, bus-factor math).
- No secrets in code or logs. Read tokens from environment variables only.

## Commands
- `npm test` — all workspace tests
- `npm run dev` — web app
- `npm run mcp` — MCP server over stdio
