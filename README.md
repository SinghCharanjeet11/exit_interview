<div align="center">

# Exit Interview

**Before you delete that line, know its story.** Exit Interview explains why any line of code exists, with a source for every sentence, and warns before a change removes one that was somebody's bug fix.

![Web](https://img.shields.io/badge/web-Next.js%2016-000000?logo=nextdotjs&logoColor=white)
![Language](https://img.shields.io/badge/language-TypeScript-3178C6?logo=typescript&logoColor=white)
![Editor](https://img.shields.io/badge/editor-Kiro%20%2B%20MCP-f0a63a)
![Sources](https://img.shields.io/badge/sources-git%20%C2%B7%20GitHub-181717?logo=github&logoColor=white)
![Model](https://img.shields.io/badge/model-optional%2C%20any%20OpenAI--compatible-555)
![Citations](https://img.shields.io/badge/uncited%20sentences-removed-brightgreen)
![Tests](https://img.shields.io/badge/tests-444%20run%20%C2%B7%200%20failed-blue)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

Built for **Kiroween 2026** · Category: **Frankenstein**

**Try it live: [ex-7569636f425d49daa35fdd8065c51b10.ecs.us-east-1.on.aws](https://ex-7569636f425d49daa35fdd8065c51b10.ecs.us-east-1.on.aws)** · open any public repository, or start from [line 12 of expressjs/cors](https://ex-7569636f425d49daa35fdd8065c51b10.ecs.us-east-1.on.aws/app?repo=expressjs/cors&file=lib/index.js&line=12)

**Watch the 2-minute demo: [youtu.be/AJk4nu54OaA](https://youtu.be/AJk4nu54OaA)**

</div>

## Table of contents

- [Why this exists](#why-this-exists)
- [How it works](#how-it-works)
- [Features](#features)
- [How it is different](#how-it-is-different)
- [Impact](#impact)
- [Built with Kiro](#built-with-kiro)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Engineering highlights](#engineering-highlights)
- [Security posture](#security-posture)
- [Getting started](#getting-started)
- [Testing](#testing)
- [Project structure](#project-structure)
- [Status and roadmap](#status-and-roadmap)
- [Ethics](#ethics)
- [Team](#team)

## Why this exists

Every developer has opened a file, found a line that looks wrong, and had no one to ask. The person who wrote it moved teams or left years ago. So the line gets "cleaned up", and the bug it was fixing comes back.

The reason almost always still exists: in a commit message, a review thread, or the issue that started it. Nobody has time to dig through all of that, and an AI that summarises history without sources is just a confident guess. Every design decision here follows from that:

| Constraint | What it forces |
|---|---|
| The answer is buried in history | Trace one line through `git log -L`, then read the pull requests, reviews and issues behind it |
| Reformatting hides the real author | A noise filter skips whitespace, formatting, rename and merge commits |
| An AI answer can be wrong | Every sentence must cite a source; a verifier removes any sentence that doesn't |
| People don't ask before they delete | Turn it around: warn when a change removes a line written on purpose |
| Developers live in their editor | The same engine runs in the browser, in Kiro through MCP, as a Kiro power, and in CI |

## How it works

Pick any line in a public GitHub repository and ask why it exists.

```mermaid
flowchart LR
    A["Pick a line"] --> B["Trace<br/>git log -L"]
    B --> C["Skip noise<br/>format, rename, merge"]
    C --> D["Gather<br/>PRs, reviews, issues<br/>numbered E1, E2…"]
    D --> E{"Model configured?"}
    E -->|Yes| F["Model writes<br/>from evidence only"]
    E -->|No| G["Quote-only answer<br/>verbatim"]
    F --> H["Verifier<br/>uncited sentences removed"]
    G --> H
    H --> I["Answer with<br/>a source for every sentence"]
```

**Before you merge** runs the same engine backwards: it reads a change, traces every line it removes or rewrites, and warns about the ones history says were written on purpose.

```mermaid
flowchart LR
    A["Pull request<br/>or saved edit"] --> B["git diff -U0<br/>removed lines"]
    B --> C["Group by git blame -w"]
    C --> D["Trace each group<br/>at the base revision"]
    D --> E{"Writing commit links<br/>an issue or explains itself?"}
    E -->|Yes| F["Fixed rules:<br/>priority, evidence label,<br/>signals, unknowns"]
    E -->|No| G["Counted as quiet"]
```

Every warning gets a priority (high, medium or low) and an evidence label (strong, partial, weak or unavailable) from fixed, versioned rules, not from a model. It says why it fired, what to check before merging, and what history can't tell you. "No historical warning found" never means "safe".

Example from `expressjs/cors`: line 12 sets `optionsSuccessStatus: 204`. Exit Interview reports that Troy Goode wrote it in August 2016 to settle issue #73 ("Preflight success statusCode should be configurable"), surfaces pull request #66 about preflight requests failing in Internet Explorer 11, and quotes a reviewer noting that some Smart TVs expect a 200. Delete that line and it warns you before the change lands.

## Features

| Feature | What it does |
|---|---|
| Explain a line or a range | Click any line, or Shift-click to explain up to 80 lines. The answer cites the commit, pull request, review or issue behind each sentence, labels its evidence, marks interpretations, and lists what history can't tell you. |
| Still unsure? | Up to five follow-ups under every answer. Four are answered from history with no model: the whole discussion, the code before, who reviewed it, what happened earlier. A typed question goes to the model when one is on, with earlier questions but never earlier replies; otherwise related passages are quoted. Every reply is checked like the first answer and keeps its source numbers. |
| Before you merge | Paste a pull request or a comparison (`main...feature`). Every removed line that was written on purpose is listed with its priority, evidence label and the issue it settled, ready to copy as a review comment. Each warning has Useful, Noisy and Incorrect buttons. |
| Open from GitHub | Paste any GitHub file, line, range, pull request or compare link, or replace `github.com` with this site's address. A bookmarklet does it from any GitHub page. |
| Try to delete it | On the landing page, delete lines of real code and see what history says about each one, recorded from the real engine. |
| Listen | Answers and warnings can be read aloud by the browser's own voice, with each sentence highlighted as it is spoken. |
| Knowledge at risk | Files mostly written by inactive contributors, with a bus factor and a candidate reviewer per file, and the data window it was measured over. |
| People | Every contributor on a timeline: when they were active, what they wrote, whether they are still committing. |
| Handover note | For someone about to leave: the files they hold, the reasons behind their changes, the gaps nobody wrote down and who could take over, built from history only and downloadable as Markdown. |
| Answer mode | A chip says whether answers are written by a model or built only from quotes. |
| MCP server | `check_change`, `explain_line`, `follow_up`, `trace_line`, `files_at_risk`, `list_contributors`, `handover_note` for Kiro or any MCP client. |
| Kiro hook | On every save, checks your edit and warns in chat only if it removed a line written on purpose. |
| Kiro power | The MCP server plus four skills: review a change, explain a line, knowledge at risk, cited handover note. |
| GitHub Action | Writes the Before you merge report to the job summary and one pull request comment, falls back safely for forks, and can fail on high priority. See [docs/github-action.md](docs/github-action.md). |
| Terminal | `npm run why -- expressjs/cors lib/index.js 12` (or `20-24`) prints the cited answer, `--more reviews` or `--ask "…"` a follow-up; `npm run handover` writes a handover note; `--json` for scripts. |
| Benchmark | `npm run bench`: 30 labelled scenarios that gate the warning rules in CI. See [docs/benchmark](docs/benchmark/README.md). |

## How it is different

| | AI code explainer | `git blame` | Exit Interview |
|---|---|---|---|
| Answers *why*, not *what* | Guesses from the code | Shows *who* and *when* | Reads the discussion behind the change |
| Sources | Usually none | One commit | Every sentence cites a commit, PR, review or issue |
| Hallucinations | Shipped to the user | Not applicable | Removed by a verifier before you see them |
| Reformatting commits | Not considered | Blames the formatter | Skipped as noise |
| Before you delete | Nothing | Nothing | Warns on save, on a pull request and in CI |
| Works without AI | No | Yes | Yes: quote-only answers from the history itself |
| Where it runs | A chat window | Terminal | Browser, Kiro (MCP, hook, power), GitHub Action, terminal |

## Impact

- **Clean-ups stop reintroducing old bugs.** The warning arrives while you edit, not after production breaks.
- **Onboarding gets answers, with sources.** A new engineer can ask the history instead of the one person who might remember.
- **Knowledge risk becomes visible.** Teams see which files only an inactive contributor understood, while someone can still ask, and get a handover note before someone leaves.
- **Reviews get context for free.** The pull request comment shows which issue a removed line was fixing.
- **It respects people.** Only public history, answers labelled as summaries, voices never imitated, and contributors can opt out.

## Built with Kiro

Everything Kiro used to build and run this project is in [`.kiro/`](.kiro):

| Kiro feature | In this repository |
|---|---|
| Specs | 5 specs, each with requirements, design and tasks: line tracing, contributors and answers, web experience, change check, model answers |
| Steering | `product.md`, `tech.md`, `structure.md`, and `citations.md`, which holds the rule that every sentence needs a source |
| Agent hooks | Run core tests on save · Citation guard on prompt and verifier changes · Build diary on finished tasks · Before you merge on every saved source file |
| MCP | [`packages/mcp`](packages/mcp), configured in [`.kiro/settings/mcp.json`](.kiro/settings/mcp.json) |
| Powers | [`power/exit-interview`](power/exit-interview): MCP server plus four skills |
| Property-based tests | `fast-check` properties for the noise filter, issue-link parser, citation verifier and diff parser |

## Tech stack

| Layer | Technology |
|---|---|
| Engine | TypeScript, Node.js 20+, git through `execFile` (never a shell) |
| Sources | git (`log -L`, `blame -w`, `diff -U0`), GitHub REST API with an on-disk cache |
| Answers | Any OpenAI-compatible chat endpoint (optional), citation verifier |
| Web | Next.js 16 (App Router), React 19, Tailwind CSS v4 tokens, Geist |
| Editor | Model Context Protocol SDK (stdio), Kiro hooks, Kiro power |
| Speech | Web Speech API (the browser's own voices) |
| CI | GitHub Actions: tests, typecheck, build, Before you merge comment |
| Tests | Vitest, fast-check, Playwright, axe-core |

## Architecture

### System

One engine, five ways in. No database: clones and GitHub responses are cached on disk.

```mermaid
flowchart TB
    subgraph Clients
        W["Browser<br/>landing + app"]
        K["Kiro<br/>MCP, hook, power"]
        CI["GitHub Action"]
        T["Terminal<br/>npm run why"]
    end
    W -->|"HTTP + NDJSON streams"| API["Next.js API routes<br/>validate → rate limit → work"]
    API --> CORE
    K -->|"stdio"| MCP["MCP server"] --> CORE
    CI --> CORE
    T --> CORE
    subgraph CORE["packages/core"]
        TR["trace + noise"] --> EV["evidence"]
        EV --> AN["answer + verify"]
        DF["diff + change check"] --> TR
        GH["contributors + risk"]
    end
    CORE --> GIT[("git clones<br/>disk cache")]
    CORE --> GHAPI["GitHub REST API"]
    AN -.->|"optional"| LLM["OpenAI-compatible model"]
```

### Explaining a line, end to end

```mermaid
sequenceDiagram
    actor U as Developer
    participant UI as App
    participant API as /api/explain
    participant G as git
    participant GH as GitHub API
    participant M as Model (optional)
    participant V as Verifier

    U->>UI: clicks line 12
    UI->>API: repo, file, line
    API->>G: log -L 12,12 (skip noise)
    G-->>API: commits that wrote the line
    API->>GH: pull requests, reviews, linked issues
    GH-->>API: evidence E1…En
    API->>M: question + evidence only
    M-->>API: sentences with citations
    API->>V: check every citation and quote
    V-->>API: unsupported sentences removed
    API-->>UI: answer, sources, history
    UI-->>U: cited answer, Listen, Copy as Markdown
```

## Engineering highlights

- **The verifier is the product.** A sentence with no citation, a citation to a source that was never read, or a misquote is removed, not softened. Property-based tests throw random answers at it to prove the rules hold.
- **It works with no AI at all.** Without a model, answers are built from verbatim quotes, so the core promise never depends on a paid API.
- **Noise is skipped, not blamed.** Formatting-only, whitespace, rename and merge commits are recognised, so the answer names the commit that actually wrote the line.
- **The diff parser is tested against real git.** Its property test compares parsed output with `git diff --no-index` on random edits.
- **Merged pull requests compare correctly.** A merge commit puts the PR head inside the default branch; the check compares with the merge's first parent instead of finding nothing.
- **Progress is honest.** Opening a repository and checking a pull request stream their real stages; nothing is estimated.
- **Rules, not a model, decide priority.** Warning priority and evidence labels come from fixed, versioned rules that are published on the AI page and gated by a 30-scenario benchmark in CI.
- **History is data, never instructions.** Commit messages, issues and reviews go to the model inside marked untrusted blocks, capped in size, with secrets redacted first.
- **One engine everywhere.** The web app, MCP server, Kiro hook, GitHub Action and terminal command all call the same functions, so a fix lands in every surface at once.

## Security posture

There are no accounts, sessions or database. Every route reads public history, so the risks are abuse, injection and leaks, and each is handled in one place:

| Surface | Protection |
|---|---|
| Inputs | One module validates every parameter: repository slug (GitHub only), path (no traversal or option-like values), line and range, commit id (hex only), pull request number, compare range, GitHub links (https github.com only, no traversal, encoded or not) |
| Abuse | Per-client rate limits plus a global cap of 4 concurrent git jobs, which holds even if a client rotates addresses |
| Request bodies | JSON only, at most 8 KB, an object at the top level |
| Responses | CSP, `X-Frame-Options: DENY`, `nosniff`, referrer and permissions policies; API responses never cached; no CORS grant |
| Disk | Clones over the size limit refused after cloning; at most 40 clones kept, least recently used evicted |
| Errors | Unexpected errors return one generic sentence; detail stays in the server log |
| Privacy | Contributor emails never leave the server; `.exitinterview-ignore` and an operator list hide people who opted out |
| Secrets | Tokens read from the environment only; the status endpoint reports whether a model is set, never the key; secrets in code and history are redacted before display or a model sees them |
| Feedback | Only the repository, the finding's file and lines, the writing commit, the rules version, the verdict and an optional short reason (redacted) are stored, in a capped file; no names, code or addresses |
| CI | Actions pinned to commit SHAs, read-only for forks, no `pull_request_target`; see [docs/github-action.md](docs/github-action.md) |

The full audit, with every finding, fix and remaining risk, is in [`docs/audit/HACKATHON_WEBSITE_AUDIT_REPORT.md`](docs/audit/HACKATHON_WEBSITE_AUDIT_REPORT.md).

## Getting started

### Prerequisites

- Node.js 20 or newer
- git 2.40 or newer
- Optional: a GitHub token (raises the API limit from 60 to 5,000 requests per hour)
- Optional: any OpenAI-compatible model endpoint for model-written answers

### Run it

```bash
npm install
cp .env.example apps/web/.env.local   # optional: GITHUB_TOKEN, LLM_BASE_URL, LLM_API_KEY, LLM_MODEL
npm run dev                            # http://localhost:3000
```

### In Kiro

Open the repository in Kiro. The MCP server in `.kiro/settings/mcp.json` starts by itself, and the hooks and steering load from `.kiro/`. To use it in another workspace, import the power from `power/exit-interview` (set `EXIT_INTERVIEW_HOME` to this folder first).

### From the terminal

```bash
npm run why -- expressjs/cors lib/index.js 12
npm run why -- expressjs/cors lib/index.js 20-24
npm run why -- expressjs/cors lib/index.js 12 --json
npm run why -- expressjs/cors lib/index.js 12 --more before     # or discussion, reviews, earlier
npm run why -- expressjs/cors lib/index.js 12 --ask "Why 204 and not 200?"
npm run handover -- expressjs/cors "Troy Goode" --out handover.md
npm run bench                          # the warning-rules benchmark
```

### A five-minute walkthrough

1. Open the landing page and press the bin next to **line 12** in *Try to delete it*. Read the warning, then press **Listen**.
2. Open the app, choose **expressjs/cors**, click **line 12** and hover the citations. Under **Still unsure?**, press **What did the code look like before?**
3. Switch to **Before you merge** and run **#35**. Open **Why was line 105 written?**
4. Open **Knowledge at risk** and click a file that only one person wrote.
5. In Kiro, delete line 12 of `lib/index.js` in a cors checkout and save: the hook warns you in chat.

### Deploy

The API runs git, so it needs a Node server rather than static hosting or serverless functions. The `Dockerfile` builds one image (Node 22 on Debian 13 with git, running as the unprivileged `node` user); pass the public address as a build argument so social previews point at it.

```bash
docker build --build-arg SITE_URL=https://your.host -t exit-interview .
docker run -p 3000:3000 --env-file .env exit-interview
```

**AWS (the live site).** It runs on Amazon ECS Express Mode: one Fargate task (0.5 vCPU, 1 GB, fixed at one), the HTTPS load balancer Express Mode creates, and health checks on `/api/status`. The image is built by AWS CodeBuild from this repository and stored in ECR with scan on push. `GITHUB_TOKEN` is a fine-grained token with no permissions, kept in Systems Manager Parameter Store as a SecureString and passed in as a container secret; the task's role may read only that one parameter. Set `TRUSTED_PROXIES=1` (one load balancer in front) so rate limits use the address the load balancer adds. The load balancer's idle timeout is raised to 300 seconds for large first-time clones.

**Render.** `render.yaml` is a blueprint: New → Blueprint, pick this repository, and fill in `SITE_URL`, `GITHUB_TOKEN` and optionally the `LLM_*` variables.

## Testing

```bash
npm test -w packages/core          # engine: unit + property-based
npm test -w apps/web               # web: validation, limits, errors
npx tsx scripts/audit/run-all.ts   # everything: build, server, API, browser, accessibility, performance
```

On the current commit:

| Suite | Result |
|---|---|
| Engine, Vitest + fast-check | 124 passed: tracing, noise, evidence, verifier, diff parser, change check, risk rules, links and refs, handover, prompt injection, Markdown injection, model path |
| Web unit | 57 passed: input validation, rate limits, body limits, error hygiene, GitHub link handling |
| API, against a production build | 89 passed: every endpoint with valid, invalid, malformed and oversized input, wrong methods, traversal, SSRF, headers, rate limits |
| Browser, Playwright (desktop + phone) | 114 passed, 4 skipped by design (phone-only and desktop-only interactions); console errors fail a test |
| Accessibility, axe-core WCAG 2.1 AA | 32 passed: every page and app view at both sizes |
| Performance | 24 passed: zero layout shift on every page |
| Benchmark of the warning rules | 30 of 30 scenarios, every gate passes ([report](docs/benchmark/README.md)) |

Results are written to [`docs/audit/website_test_results.json`](docs/audit/website_test_results.json) by the test reporters themselves.

## Project structure

```text
packages/core/            the engine
├── src/
│   ├── trace.ts          a line → the commits that changed it
│   ├── noise.ts          formatting, rename, merge and bump detection
│   ├── evidence.ts       numbered evidence from PRs, reviews and issues
│   ├── verify.ts         removes any sentence without a valid citation
│   ├── seance.ts         askGhost(): explain one line
│   ├── diff.ts           removed lines from git diff -U0
│   ├── change.ts         checkChange(): Before you merge
│   ├── risk.ts           fixed rules: priority, evidence label, signals, unknowns
│   ├── refs.ts           GitHub links, blob refs, compare ranges
│   ├── handover.ts       cited handover note, no model
│   └── ghosts.ts         contributors, inactivity, knowledge at risk
└── test/                 unit, integration and property-based tests

packages/mcp/             MCP server: seven tools over stdio
apps/web/                 Next.js landing page and app
├── app/api/              one route per endpoint
├── lib/server/           validate, guard (rate limits), respond, engine
├── components/           app/ (workspace views) and landing/
└── tests/                unit/, api/, e2e/ (Playwright, axe-core)
power/exit-interview/     Kiro power: plugin.json, mcp.json, four skills
.kiro/                    specs, steering, hooks, MCP settings
scripts/                  audit runner, demo data builders, PR check, why, handover
bench/                    benchmark scenarios and runner
docs/                     build diary, audit report, benchmark, GitHub Action guide
```

## Status and roadmap

| Area | State |
|---|---|
| Line tracing, noise filter, evidence, verifier | Done |
| Contributors and knowledge at risk | Done |
| Before you merge: app, MCP, Kiro hook, GitHub Action | Done, with priority, evidence labels and compare ranges |
| Line ranges, GitHub deep links, handover notes, feedback | Done |
| Benchmark of the warning rules | Done: 30 scenarios with labels written by the team; real-world accuracy needs maintainer labels |
| Web app, landing page, accessibility, security hardening | Done |
| Model-written answers | Works with any OpenAI-compatible endpoint; quote-only answers otherwise |
| Private repositories | Planned, through a GitHub App, with history that never leaves the company's machines |
| GitLab and Bitbucket | Planned |
| Before you merge as an installable GitHub App | Planned |

## Ethics

Exit Interview only uses what people already wrote in public history. Answers are labelled as summaries, every claim links to its source, voices are never imitated, and contributors can opt out with a `.exitinterview-ignore` file. Ground rules for contributors:

- **No sentence without a source.** See [`.kiro/steering/citations.md`](.kiro/steering/citations.md).
- **Never return a contributor's email** or any token from an API route.
- **Never commit `.env` files** or keys. Copy `.env.example`.

## Team

- [Charanjeet Singh](https://github.com/SinghCharanjeet11)

## License

[MIT](./LICENSE)
