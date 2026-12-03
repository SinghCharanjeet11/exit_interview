# Design: Handover

- `ghosts.ts`: `RepoStats` gains `firstDate` and `commits`; `hauntedFilesFrom` adds
  `candidate: { name, share } | null` (the active author with the largest share).
- `handover.ts`: `buildHandover({ repoDir, stats, person, gh, slug, ignore, days })` →
  `{ markdown, files, changes, gaps, candidates }`.
  1. Find the person by name (emails never leave the server).
  2. Files they hold: share ≥ 0.5 of a living file's added lines (top 8).
  3. For each file: `git log --author=<email> --format=… -- file` (max 20), keep commits with
     issue/PR references or a body ≥ 40 characters, and attach titles from GitHub (capped).
  4. Gaps: held files with no documented change.
  5. Candidates: active authors by share across the held files (top 3).
- `/api/handover` POST `{ repo, person }` → `{ markdown, ... }`, rate limited as heavy work.
- People view: "Handover note" button per row; a dialog with the rendered preview, Copy and
  Download `.md`.
- MCP `handover_note({ repo, person })`; CLI `npm run why -- --handover owner/repo "Name"`.
