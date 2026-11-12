---
name: knowledge-at-risk
description: Find the files that only one person, or only people who have left, really understand.
---

# Knowledge at risk

Use this when someone asks which parts of a codebase are risky, who owns what, or where to focus documentation.

1. Call `files_at_risk` with `repo` (workspace path or `owner/repo`).
2. Present the top files with their bus factor and the share written by people who have left. A bus factor of 1 means one person wrote more than half of the file.
3. Call `list_contributors` if the user asks who those people are. Use names as they appear; never show email addresses.
4. Suggest concrete next steps for the riskiest file: run `explain-line` on its least obvious lines, and write down what you learn next to the code.
