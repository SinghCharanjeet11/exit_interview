# Design: Risk findings

## Where it sits
```
checkChange()  (change.ts, unchanged flow)
  └─ for each writing commit: refs, titles   (existing)
       └─ collectFacts()      reviews of the first PR, files changed in the commit,
                              issue/PR bodies already fetched for titles
            └─ assessFinding()   (risk.ts, pure)
                 → signals[], priority, evidence, unknowns[], actions[]
  └─ ChangeReport + coverage { files, skippedByReason, historyLimited, policy }
```

`risk.ts` is pure: it takes a `FindingFacts` object and returns an assessment. All git and
GitHub reads happen in `change.ts`. This keeps the rules property-testable and makes the
benchmark (`bench/`) run them on fixtures.

## Types
```ts
type Priority = "high" | "medium" | "low";
type EvidenceQuality = "strong" | "partial" | "weak" | "unavailable";
interface Signal { type: SignalType; label: string; detail: string; urls: string[] }
interface FindingFacts {
  subject; body; area; refs: ChangeRef[];          // from the finding
  refBodies: { number; text }[];                  // issue/PR text that was read
  linksRead: boolean;                              // false when GitHub was unavailable
  reviews: { pr: number; count: number; url: string } | null;
  testsInCommit: string[];                         // test files changed by the writing commit
  lineage: "revert" | "cherry-pick" | null;
}
interface Assessment { priority; priorityReason; evidence; evidenceReason; signals; unknowns; actions }
```

`ChangeFinding` gains `priority`, `evidence`, `signals`, `unknowns`, `actions`,
`priorityReason`, `evidenceReason`. `ChangeReport` gains `coverage` and `policy`.

## Word lists
- bug-fix: fix, fixes, bug, regression, crash, broke, broken, workaround, hotfix, incorrect
- security: security, vulnerab*, CVE-, XSS, CSRF, injection, sanitiz*, escape, auth*, permission, CORS bypass
- compatibility: IE ?\d+, Internet Explorer, Safari, legacy, backward(s)? compat*, polyfill, older browsers, Node \d+

Matches are whole-word and case-insensitive. Each match records the word and the source
(commit message, issue #N, PR #N).

## Policy version
`RISK_POLICY = "2026-12-03"`, exported from `risk.ts`, copied into every report and printed
by every surface. A rule change means a new version.

## Rename detection
`git diff` runs with `--find-renames` and `--no-ext-diff`. A 100% rename has no hunks, so it
yields no removed lines. A rename with edits yields removed lines under the old path, which
`parseRemovedLines` already reads from the `---` header.
