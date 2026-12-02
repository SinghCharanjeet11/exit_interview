# Tasks: Before you delete it (change check)

- [ ] 1. `diff.ts`: parse removed lines from `git diff -U0`
  - [ ] 1.1 Headers, renames, binary markers, `/dev/null` sides
  - [ ] 1.2 Property test: reported base lines match the base file
  - _Requirements: 1.3, 1.4_
- [ ] 2. `change.ts`: `checkChange` over a base..head range or the working tree
  - [ ] 2.1 Filters and caps, unchecked count
  - [ ] 2.2 Trace at base, group by writing commit, documented rule
  - [ ] 2.3 Issue and PR titles from GitHub, opt-outs
  - [ ] 2.4 Integration test on a temp repo: a line added "to fix #7" is flagged when removed, a formatting-only line is not
  - _Requirements: 2.1–2.5, 3.1–3.4_
- [ ] 3. `resolvePullRequest`: fetch `pull/N/head`, merge base
  - _Requirements: 1.1_
- [ ] 4. MCP tool `check_change` and power skill `review-change`
  - _Requirements: 4.1, 4.4_
- [ ] 5. Kiro hook `fence-check`
  - _Requirements: 4.2_
- [ ] 6. Web: `/api/check`, "Review a change" view, explain at base revision, landing section
  - _Requirements: 4.3_
