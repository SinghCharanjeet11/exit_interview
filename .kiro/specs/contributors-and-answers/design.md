# Design: Contributors, knowledge at risk and answers

## Data source
One pass of `git log --no-merges --no-renames --numstat` gives author, date and lines
added per file for every commit. Everything (contributors, files at risk) is derived from that
single parse, so the cost is one git call per repository, cached by HEAD sha.
Code names: `ghosts.ts` holds contributor logic and `askGhost()` explains one line.

## Pure functions (property-tested)
- `busFactor(lineCounts)`: sort descending, count authors until the running sum passes 50%.
  Properties: 1 ≤ result ≤ authors; invariant under permutation; a single author → 1.
- `isDeparted(last, head, days)`: monotonic in `days`.

## Explaining a line
`askGhost()` = `traceLine` → `buildEvidence` → `buildSeancePrompt` → `chatJson` →
`parseRawAnswer` → `verifyAnswer`. With no model configured, `extractiveAnswer()` builds one
cited sentence per evidence item from its title and date, so the product still works
offline and in tests.
