# Exit Interview power for Kiro

Brings Exit Interview into any Kiro workspace: get warned before you delete a line that exists for a reason, ask why a line exists, find knowledge at risk, and prepare a cited handover before someone leaves.

## Contents

- `plugin.json`: the power manifest (Agent Plugins format).
- `mcp.json`: starts the Exit Interview MCP server with seven tools: `check_change` (local edits, a pull request or a comparison), `explain_line` (a line or a range), `follow_up` (more about the same lines), `trace_line`, `files_at_risk` (with candidate reviewers), `list_contributors` and `handover_note`.
- `skills/review-change`: before a clean-up is committed or a pull request merged, the removed lines that were written on purpose.
- `skills/explain-line`: how to ask about one line and keep every citation.
- `skills/knowledge-at-risk`: files with a bus factor of 1 or written mostly by inactive contributors, and who could review them.
- `skills/handover`: a cited handover note for a teammate who is leaving.

## Install

1. Clone this repository and run `npm install` at its root.
2. Set `EXIT_INTERVIEW_HOME` to the clone's absolute path. Optionally set `GITHUB_TOKEN`, and `LLM_BASE_URL`, `LLM_API_KEY` and `LLM_MODEL` for model-written answers.
3. In Kiro, open the Powers panel, choose Add Custom Power, then Import power from a folder, and pick `power/exit-interview`.
4. Ask "why does line 12 of lib/index.js exist?" in a workspace with git history.
