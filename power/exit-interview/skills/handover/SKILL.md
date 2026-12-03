---
name: handover
description: Prepare a cited handover note for a teammate who is leaving or changing teams, covering the files they hold, the reasons behind their changes, the gaps nobody recorded, and who could take over.
---

# Handover before someone leaves

Use this when a contributor is leaving or changing teams and the user wants their knowledge captured.

1. Call `list_contributors` and confirm which contributor the user means. Use their name exactly as it appears there.
2. Call `handover_note` with `repo` and `person`. It is built from history only, without a language model, and every change in it links to its commit or issue.
3. For the files listed under "Knowledge gaps", pick the two or three lines that encode a decision and call `explain_line` on each (use `endLine` for a block). Answers that come back silent become questions to ask the person before they go.
4. Give the user the note, then the open questions. Keep every link.
5. Never invent a reason, and never call a candidate an expert: "Who could take it over" is based on commits only.
6. Say "inactive", not "left": history shows when someone stopped committing, not whether they left.
