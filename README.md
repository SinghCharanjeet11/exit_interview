# Exit Interview

**Know why every line of code exists.**

When engineers leave, the reasons behind their code leave with them. Exit Interview
reads a repository's history (commits, pull requests, review threads and the issues
behind them) and answers *"why is this code like this?"*. Every sentence is footnoted to
a real commit, PR or issue. If there is no evidence, it says so instead of guessing.

It also works the other way round. Before a clean-up lands, **Before you merge** lists
every line the change removes or rewrites that history says was written on purpose, with
the issue it settled, in Kiro as you save, on a pull request, or as a GitHub Action comment.

Built for **Kiroween 2026** · Category: **Frankenstein**

## What it does

| Feature | What you get |
| --- | --- |
| **Before you merge** | Paste a pull request, or save a file in Kiro: every removed line written for a documented reason, with its issue. |
| **Explain a line** | Select a line, ask a question, get a cited answer traced through commit → PR → review → issue. |
| **Evidence trail** | The full chain behind a line, with formatting, rename and merge commits skipped. |
| **Contributors** | Each contributor's era, the files they shaped, and whether they still contribute. |
| **Knowledge at risk** | A map of code whose only authors have left: your bus-factor risk, file by file. |
| **MCP server** | `check_change`, `explain_line`, `trace_line`, `files_at_risk`, `list_contributors` inside Kiro or any MCP client. |
| **Kiro hook** | `.kiro/hooks/fence-check.kiro.hook` warns in chat when an edit you just saved removes a line written on purpose. |
| **GitHub Action** | `.github/workflows/before-you-merge.yml` posts the same warnings as one comment on each pull request. |
| **Kiro power** | The MCP server plus four skills (review a change, explain a line, knowledge at risk, handover note) in `power/exit-interview`. |

## The stitched-together stack

- **git** history (`blame`, `log -L`) for line-level archaeology
- **GitHub REST API** for pull requests, reviews and linked issues
- **Any OpenAI-compatible LLM endpoint**, constrained to answer only from cited evidence
- **Citation verifier** with property-based tests: unsupported sentences are removed
- **Next.js** web app: a landing page that rewinds a real line through its history, and a three-pane explain app
- **Model Context Protocol** server for editor integration

## Repository layout

```
.kiro/            specs, steering docs and agent hooks used to build this project
packages/core     the archaeology engine (tracing, evidence, verification, contributors)
packages/mcp      MCP server exposing the engine as tools
apps/web          landing page and the explain app
power/            the Kiro power: plugin.json, mcp.json and skills
docs/             build diary and submission material
```

## Getting started

Requirements: Node.js 20+, git 2.40+.

```bash
npm install
cp .env.example .env      # add your LLM endpoint and an optional GitHub token
npm test                  # unit + property-based tests
npm run dev               # web app on http://localhost:3000
```

Without an LLM configured, answers are written from the evidence alone: a summary of who
wrote the line and what it settled, then verbatim quotes. With one, the model writes the
answer and the verifier removes any sentence without a valid citation.

## Deploy

The API runs git, so it needs a Node server rather than static hosting. A `Dockerfile`
and a Render blueprint (`render.yaml`) are included: on Render choose New → Blueprint and
pick this repository, then fill in `SITE_URL`, `GITHUB_TOKEN` and `LLM_API_KEY`.

```bash
docker build -t exit-interview .
docker run -p 3000:3000 --env-file .env exit-interview
```

## Testing and audit

296 tests across the engine, the web API, the browser (desktop and phone), accessibility
(axe-core) and performance. The latest run, its security findings and how to reproduce it are in
[`docs/audit/HACKATHON_WEBSITE_AUDIT_REPORT.md`](docs/audit/HACKATHON_WEBSITE_AUDIT_REPORT.md),
with machine-readable results in [`docs/audit/website_test_results.json`](docs/audit/website_test_results.json).

```bash
npx tsx scripts/audit/run-all.ts   # build, start a server, run every suite, write the results file
```

## Ethics

Exit Interview only uses what people already wrote in public history.
Answers are labelled as AI summaries, every claim links to its source, voices are never
cloned, and contributors can opt out with a `.exitinterview-ignore` file.

## License

[MIT](./LICENSE)
