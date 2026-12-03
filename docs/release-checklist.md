# Release checklist

The end-to-end release test (blueprint EI-0603, validation plan section 6). Run every command from the repository root on a clean checkout. Results below are from 3 Dec 2026.

## Commands

| Step | Command | Result |
|---|---|---|
| Install | `npm ci` | |
| Typecheck, every workspace | `npm run typecheck` | No errors |
| Dependency advisories | `npm audit` and `npm audit --omit=dev` | 0 vulnerabilities in both |
| Engine: unit and property tests | `npm test -w packages/core` | 124 passed, including the Markdown-injection property tests |
| Web: unit tests | `npm test -w apps/web` | 57 passed |
| Benchmark gates | `npm run bench` | 30 of 30 scenarios match their labels; every gate passes |
| MCP smoke test over stdio | `npm run smoke -w packages/mcp` | 7 of 7 tool calls answer, including a refused fork compare |
| CLI, a range | `npm run why -- expressjs/cors lib/index.js 20-24` | Cited answer, strong evidence |
| CLI, a handover note | `npm run handover -- expressjs/cors "Troy Goode"` | Note with linked changes, gaps and candidates |
| Everything else: build, production server, API, browser, accessibility, performance | `npx tsx scripts/audit/run-all.ts` | 432 passed, 0 failed, 4 skipped by design: API 89, browser 114, accessibility 32, performance 24, on a production build |

## Manual pass in a fresh browser

1. Open `/` with no stored data. The hero says "Before you delete that line, know its story."; **Try a real repository** opens the app and **See how it works** scrolls to the story.
2. Open `/github.com/expressjs/cors/blob/master/lib/index.js#L20-L24`. The app opens on lines 20 to 24 and explains the range, with an evidence label and "What history can't tell you".
3. Paste `https://gitlab.com/a/b` into `/open`. It is refused with a message saying nothing was opened.
4. In **Before you merge**, check `#35`. Two high-priority warnings, each with priority and evidence labels, why it fired, what to check and what isn't known. Press **Useful** on one.
5. Check `master...someone:x`. It is refused before any request: forks aren't supported.
6. In **People**, open a handover note, copy it as Markdown and download it.
7. In **Knowledge at risk**, each file shows a candidate reviewer or "Nobody active", and the data window is stated.
8. With no model set, the mode chip says "Quote-only answers". With `LLM_BASE_URL`, `LLM_API_KEY` and `LLM_MODEL` set, it says "Model answers" with the model's name, and the sources and evidence label for the same line are unchanged (the benchmark checks this on every run).

## Release gates (validation plan)

| Gate | State |
|---|---|
| All unit, integration and browser tests pass, or skips are documented | Yes. The 4 skips are by design: three desktop-only interactions on a phone, and the phone menu on a desktop |
| Benchmark report includes precision and missed cases | Yes: `docs/benchmark/README.md` |
| No critical or high security issue open | None known; see `docs/audit/HACKATHON_WEBSITE_AUDIT_REPORT.md` |
| GitHub permissions and fork behaviour documented | Yes: `docs/github-action.md` |
| Partial results and history limits visible | Yes: coverage notes in every report; checked by the benchmark |
| Model key optional and spend capped | Yes: quote-only mode; model input and output are capped |
| Privacy, AI and retention pages match behaviour | Yes: `/privacy#feedback`, `/ai#untrusted`, `/ai#rules` |
| Demo path works from a clean browser | Steps 1 to 7 above |

## Security checks in this release

- Repository text (commit messages, issue titles, author names, quotes, model output) is escaped wherever Markdown is built, so it can't ping people, cross-reference issues, add links or close a code block. Property-tested.
- GitHub links: https github.com only, traversal refused whether encoded or not; ref names can't look like options or refspecs.
- Every new route validates input before doing work and is rate-limited; feedback is size-capped and stores no names, code or addresses.
- `/open` and `/github.com/...` only ever redirect inside the app.
- The Action is pinned to commit SHAs, has read-only access for forks, never uses `pull_request_target`, and doesn't leave its token in the checkout.
- The audit ran with a GitHub token passed to that one command only; it isn't stored anywhere in the repository.

## Known limitations

- Benchmark labels are written by the team; real accuracy needs maintainer labels, which the feedback buttons collect.
- Public GitHub repositories only in the hosted app. Without a `GITHUB_TOKEN`, GitHub allows 60 requests an hour per address, after which answers fall back to git history alone and say so.
- Comparisons across forks (`owner:branch`) are refused.
- `CODEOWNERS` and other confirmed ownership data are not read; candidate reviewers come from commits only.
- Feedback is stored in the server cache and lost on redeploy.
