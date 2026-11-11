# Exit Interview

**Know why every line of code exists.**

When engineers leave, the reasons behind their code leave with them. Exit Interview
reads a repository's history (commits, pull requests, review threads and the issues
behind them) and answers *"why is this code like this?"*. Every sentence is footnoted to
a real commit, PR or issue. If there is no evidence, it says so instead of guessing.

Built for **Kiroween 2026** · Category: **Frankenstein**

## What it does

| Feature | What you get |
| --- | --- |
| **Explain a line** | Select a line, ask a question, get a cited answer traced through commit → PR → review → issue. |
| **Evidence trail** | The full chain behind a line, with formatting, rename and merge commits skipped. |
| **Contributors** | Each contributor's era, the files they shaped, and whether they still contribute. |
| **Knowledge at risk** | A map of code whose only authors have left: your bus-factor risk, file by file. |
| **MCP server** | `explain_line`, `trace_line`, `files_at_risk`, `list_contributors` inside Kiro or any MCP client. |

## The stitched-together stack

- **git** history (`blame`, `log -L`) for line-level archaeology
- **GitHub REST API** for pull requests, reviews and linked issues
- **Any OpenAI-compatible LLM endpoint**, constrained to answer only from cited evidence
- **Citation verifier** with property-based tests: unsupported sentences are removed
- **Next.js + Three.js** interface with a 3D view of a file's history
- **Model Context Protocol** server for editor integration

## Repository layout

```
.kiro/            specs, steering docs and agent hooks used to build this project
packages/core     the archaeology engine (tracing, evidence, verification, contributors)
packages/mcp      MCP server exposing the engine as tools
apps/web          landing page and the explain app
docs/             architecture notes
```

## Getting started

Requirements: Node.js 20+, git 2.40+.

```bash
npm install
cp .env.example .env      # add your LLM endpoint and an optional GitHub token
npm test                  # unit + property-based tests
npm run dev               # web app on http://localhost:3000
```

## Ethics

Exit Interview only uses what people already wrote in public history.
Answers are labelled as AI summaries, every claim links to its source, voices are never
cloned, and contributors can opt out with a `.exitinterview-ignore` file.

## License

[MIT](./LICENSE)
