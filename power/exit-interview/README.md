# Exit Interview power for Kiro

Brings Exit Interview into any Kiro workspace: ask why a line exists, find knowledge at risk, and prepare a cited handover before someone leaves.

## Contents

- `plugin.json`: the power manifest (Agent Plugins format).
- `mcp.json`: starts the Exit Interview MCP server with four tools: `explain_line`, `trace_line`, `files_at_risk`, `list_contributors`.
- `skills/explain-line`: how to ask about one line and keep every citation.
- `skills/knowledge-at-risk`: files with a bus factor of 1 or written mostly by people who have left.
- `skills/handover`: a cited handover note for a teammate who is leaving.

## Install

1. Clone this repository and run `npm install` at its root.
2. Set `EXIT_INTERVIEW_HOME` to the clone's absolute path. Optionally set `GITHUB_TOKEN`, and `LLM_BASE_URL`, `LLM_API_KEY` and `LLM_MODEL` for model-written answers.
3. In Kiro, open the Powers panel, choose Add Custom Power, then Import power from a folder, and pick `power/exit-interview`.
4. Ask "why does line 12 of lib/index.js exist?" in a workspace with git history.
