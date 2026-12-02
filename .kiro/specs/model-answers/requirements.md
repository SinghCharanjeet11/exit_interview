# Requirements: Model-written answers, status and a terminal command

## Introduction
Exit Interview answers without a language model (extractive answers built from verbatim
quotes) and can use any OpenAI-compatible model when `LLM_BASE_URL`, `LLM_API_KEY` and
`LLM_MODEL` are set. Today nobody can tell which mode a deployment is in, the model path has
no end-to-end test, and the only way to ask about a line is the browser or an MCP client.
This spec closes task 8 of the web-experience spec.

## Requirement 1: Say which answer mode is active
**User story:** As a visitor or a judge, I want to see whether answers are written by a model
or built from quotes, so that I know what I am reading.

### Acceptance criteria
1.1 THE SYSTEM SHALL expose `GET /api/status` returning
    `{ model: { configured: boolean, name: string | null }, github: { token: boolean } }`.
1.2 THE status response SHALL NEVER contain an API key, a token, a base URL or any part of them.
1.3 WHEN no model is configured THE SYSTEM SHALL report `configured: false` and `name: null`.
1.4 `GET /api/status` SHALL use the shared rate limit ("read" bucket) and answer 405 to other methods.

## Requirement 2: Show the mode in the app
**User story:** As a user of the app, I want a small, quiet indicator of the answer mode, so that
model answers are labelled where I read them.

### Acceptance criteria
2.1 THE app top bar SHALL show a small status chip: "Model answers · <model name>" when a model is
    configured, otherwise "Quote-only answers".
2.2 The chip SHALL have a tooltip and an accessible name explaining the mode in one sentence.
2.3 WHEN the status request fails THE SYSTEM SHALL hide the chip, never show an error.
2.4 The chip SHALL follow the design tokens (graphite, one amber accent) and pass the existing
    accessibility and phone-layout tests.

## Requirement 3: Ask from the terminal
**User story:** As a developer, I want to ask why a line exists from my terminal, so that I can use
Exit Interview in scripts and from the Kiro CLI.

### Acceptance criteria
3.1 `npm run why -- <owner/repo | local path> <file> <line> [question]` SHALL print the answer
    with its citations and a numbered source list.
3.2 THE command SHALL use the same engine (`askGhost`) as the web app and the MCP server, including
    opt-outs from `.exitinterview-ignore`.
3.3 WHEN arguments are missing or invalid THE command SHALL print a usage line and exit with code 2.
3.4 WHEN the line cannot be traced THE command SHALL print the reason and exit with code 1.
3.5 `--json` SHALL print the raw result as JSON instead of text.

## Requirement 4: Prove the model path keeps the citation rules
**User story:** As a maintainer, I want tests for the model path, so that turning a model on can
never let an unsupported sentence through.

### Acceptance criteria
4.1 WITH a stub model that returns valid cited JSON THE answer SHALL be in `model` mode and keep
    only sentences whose citations exist in the evidence.
4.2 WITH a stub model that returns a sentence citing an unknown source THE verifier SHALL remove it
    and report it in `removed`.
4.3 WITH a stub model that returns invalid JSON, or an answer the verifier empties completely, THE
    SYSTEM SHALL fall back to the extractive answer.
4.4 These tests SHALL run without network access (stubbed `fetch`).
