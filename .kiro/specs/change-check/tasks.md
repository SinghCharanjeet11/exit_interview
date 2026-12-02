# Tasks: Before you delete it (change check)

- [x] 1. `diff.ts`: parse removed lines from `git diff -U0`
  - [x] 1.1 Headers, renames, binary markers, `/dev/null` sides
  - [x] 1.2 Property test: reported base lines match the base file
  - _Requirements: 1.3, 1.4_
- [x] 2. `change.ts`: `checkChange` over a base..head range or the working tree
  - [x] 2.1 Filters and caps, unchecked count
  - [x] 2.2 Trace at base, group by writing commit, documented rule
  - [x] 2.3 Issue and PR titles from GitHub, opt-outs
  - [x] 2.4 Integration test on a temp repo: a line added "to fix #7" is flagged when removed, a formatting-only line is not
  - _Requirements: 2.1–2.5, 3.1–3.4_
- [x] 3. `resolvePullRequest`: fetch `pull/N/head`, merge base
  - _Requirements: 1.1_
- [x] 4. MCP tool `check_change` and power skill `review-change`
  - _Requirements: 4.1, 4.4_
- [x] 5. Kiro hook `fence-check`
  - _Requirements: 4.2_
- [x] 6. Web: `/api/check`, "Review a change" view, explain at base revision, landing section
  - _Requirements: 4.3_
