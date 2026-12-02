# Design: Before you delete it (change check)

## Flow
```
input (PR link | local path)
  └─ resolveChange()        → { repoDir, base, head | WORKTREE }
       └─ git diff -U0 base [head]
            └─ parseRemovedLines()   → [{ file, line (at base), text }]
                 └─ filter + cap (Req 1.3–1.5, 2.4)
                      └─ traceLine(file, line, { rev: base })   per line
                           └─ group by writing commit (trace.latest)
                                └─ parseIssueRefs(subject + body) + PR "(#N)"
                                     └─ GitHub titles (optional)
                                          └─ ChangeReport
```

## Modules
- `packages/core/src/diff.ts`: `parseRemovedLines(diff)`. A pure function over
  `git diff -U0` output. It reads `diff --git`, `---`/`+++` headers and `@@ -a,b +c,d @@` hunks,
  and returns base-side line numbers of removed lines. Property-tested: every
  removed line it reports has the text that `git show base:file` has at that line (checked
  against a synthetic file and generated hunks).
- `packages/core/src/change.ts`:
  - `resolvePullRequest(repoDir, number)` runs `git fetch origin pull/N/head:refs/exit-interview/pr-N`,
    then the base is `git merge-base HEAD refs/exit-interview/pr-N`.
  - `checkChange({ repoDir, base, head?, gh, ignore })` returns a `ChangeReport`.
  - Lines are grouped by `git blame -w` first so that one trace covers each group. When the
  shared blame commit is noise (formatting), every line in the group is traced on its own.
- Tracing reuses `traceLine` with `rev: base`, so the noise rules and opt-outs are the
    same as for a single line.

## Types
```ts
interface ChangeFinding {
  commit: { sha; author; date; subject; body; url };
  locations: { file; lines: number[]; text: string[]; replaced; area }[];  // one per file, same writing commit
  area: "code" | "test" | "config" | "docs";   // ranks code warnings above docs
  refs: { number; title?; url; kind: "issue" | "pull-request" | "unknown" }[];
  documented: boolean;      // Req 2.3
}
interface ChangeReport {
  base: string; head: string | "WORKTREE";
  checkedLines: number; skippedLines: number;
  findings: ChangeFinding[];  // documented first (Req 3.1)
  quiet: number;              // checked lines with no documented reason (Req 3.2)
}
```

## Headline wording (Req 3.3)
The headline is built only from structured fields:
"Removes lines 12–13 of lib/index.js. Troy Goode wrote them in Aug 2016: "Add
optionsSuccessStatus" (fixes issue #73: "Preflight success statusCode should be configurable")."
The quoted parts are commit subjects and issue titles, copied verbatim.

## Surfaces
- MCP `check_change(repo, pr?)` returns Markdown: one bullet per documented finding, then a
  one-line quiet summary.
- Hook `.kiro/hooks/fence-check.kiro.hook` fires on `fileEdited` for source files. It asks the
  agent to call `check_change` with the workspace path and to say nothing if there are no
  documented findings.
- Web `POST /api/check { pr }` streams the stages (fetching the pull request, reading the
  diff, tracing n lines) the same way `/api/repo` does. The view lists findings as cards.
  "Explain" calls `/api/explain` with `rev = base`.
- Power skill `review-change`.

## Limits and failure
- Caps from Req 1.5. Each trace runs with `maxCommits: 30`.
- A failed trace skips that line and counts it as unchecked. It never fails the report.
- No GitHub token means no titles. Findings still show the refs as links.
