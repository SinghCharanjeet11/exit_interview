---
name: explain-line
description: Explain why a line of code exists, using only its git history, pull requests, reviews and issues, with a source for every sentence.
---

# Explain why a line exists

Use this when someone asks why code is written a certain way, who wrote it, or whether it is safe to change.

1. Find the file path relative to the repository root and the 1-based line number. If the user selected a range, pick the line that carries the decision (the condition, the constant, the unusual call).
2. Call `explain_line` with `repo` (the workspace path, or `owner/repo`), `file`, `line` and the user's question in their own words.
3. Show the answer as returned. Keep every citation marker (`[E3]`) next to its sentence and keep the evidence links.
4. Do not add reasons of your own. If you want to say something the answer does not say, it needs a citation from the evidence list; otherwise leave it out.
5. If the tool returns "No commit, review or issue explains this line yet", say so plainly. Offer `trace_line` to show the raw history instead of guessing.
6. If the user is still unsure, call `follow_up` on the same `file` and `line` instead of explaining from memory: `intent` "discussion", "before", "reviews" or "earlier", or "question" with their question. Pass the questions already asked in `earlier`, never earlier answers. Source numbers stay the same as in the first answer. Stop after five follow-ups and suggest asking someone who knows the code.
7. Before suggesting the line be removed or changed, point out the issue or review the answer cites, so the user can check the original reason still applies.
