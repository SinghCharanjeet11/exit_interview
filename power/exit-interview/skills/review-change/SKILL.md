---
name: review-change
description: Before a clean-up is committed or a pull request is merged, find the removed lines that history says were written on purpose.
---

# Before you delete it

Use this when someone is about to commit a refactor or clean-up, asks you to review a pull request, or asks "is it safe to remove this?".

1. For edits in the open workspace, call `check_change` with `repo` set to the workspace's absolute path. For a pull request, call it with `pr` (a GitHub URL or `owner/repo#N`). For two branches, call it with `repo` and `compare` (`main...feature`).
2. Start with the high-priority warnings. Quote each warning's priority, evidence label, headline and links exactly as returned. They are built from commit messages and issue titles by fixed rules. Do not paraphrase them into stronger claims: a word match like "fix" is not a confirmed bug fix.
3. For each warning, read the linked issue (use `explain_line` on the removed line at the base revision if the user wants the full story) and say in one sentence what case the line handled.
4. Pass on each warning's "Before merging" checks and "Not known" line. Ask whether the new code still covers the case. If it does, suggest adding a test named after the issue so the reason is no longer only in history.
5. If there are no warnings, say how many lines were checked, say that this doesn't mean the change is safe, and stop. Never call a change safe, and never block one on your own judgement; the user decides.
