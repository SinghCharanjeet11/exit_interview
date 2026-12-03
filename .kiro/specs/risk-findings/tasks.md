# Tasks: Risk findings

- [ ] 1. `risk.ts`: signals, priority, evidence quality, unknowns, actions (pure)
  - [ ] 1.1 Unit tests for every rule combination; property: no assessment is High without a direct signal
  - [ ] 1.2 Property: age and author never change the result
  - _Requirements: 1.1–1.5, 2.1–2.8, 3.1–3.2_
- [ ] 2. `change.ts`: collect facts (reviews of the first PR, test files in the writing commit, revert/cherry-pick lineage, linked text)
  - _Requirements: 1.1, 1.2_
- [ ] 3. Coverage: skip reasons, shallow history, policy version, explicit rename detection
  - [ ] 3.1 Integration tests: pure rename, rename with edits, whole-file deletion, binary file, shallow clone
  - _Requirements: 4.1–4.6_
- [ ] 4. `renderChangeMarkdown`: priority, evidence, why it fired, actions, coverage, "No historical warning found"
  - _Requirements: 4.3, 4.4_
- [ ] 5. Surfaces: web finding cards, MCP `check_change`, Action comment and job summary
  - _Requirements: 2.7, 4.4_
