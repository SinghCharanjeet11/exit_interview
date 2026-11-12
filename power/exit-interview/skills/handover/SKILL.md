---
name: handover
description: Prepare a handover note before a teammate leaves, covering the files only they understand and the reasons behind their key decisions, all cited.
---

# Handover before someone leaves

Use this when a contributor is leaving or changing teams and the user wants their knowledge captured.

1. Call `list_contributors` and confirm which contributor the user means.
2. Call `files_at_risk` and keep the files where that person is the main author.
3. For each of those files (at most five), pick the two or three lines that encode a decision and call `explain_line` on each.
4. Write a note with one section per file: what the file does in one sentence, then the cited reasons from `explain_line`, copied with their evidence links.
5. End with open questions: lines where the answer was silent. Those are the questions to ask the person before they go.
6. Never invent a reason. A line without evidence goes in the open questions, not in the note.
