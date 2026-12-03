# Design: Ranges, compare links and feedback

- `trace.ts`: `traceLine(…, { endLine })` traces `-L start,end`; `LineTrace.endLine` is set.
  The noise rules are unchanged.
- `seance.ts`: `askGhost({ endLine })`; the prompt names the range.
- `change.ts`: `resolveCompare(repoDir, a, b)` fetches `a` and `b` into
  `refs/exit-interview/cmp-a-<hash>` and `…-b-<hash>`, then `git merge-base`.
- `validate.ts`: `compareRange()` and `gitRef()`.
- `/api/check` accepts `{ repo, pr }` or `{ repo, compare }`.
- `/api/feedback` POST `{ repo, target, commit, policy, verdict, reason? }` appends one line
  to `<cache>/feedback.jsonl` (refused over 5 MB).
