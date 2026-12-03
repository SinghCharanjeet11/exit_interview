# Tasks: Evidence trust

- [x] 1. `assess.ts`: quality, reason, unknowns, unchanged-since (pure, unit tests)
  - _Requirements: 1.1, 1.2, 2.1, 2.2_
- [x] 2. `redact.ts` + property test; apply in evidence, change excerpts and the web masks
  - _Requirements: 4.3_
- [x] 3. Relation and basis on every evidence item
  - _Requirements: 3.1_
- [x] 4. Prompt: untrusted-evidence rule, delimiters, input cap
  - _Requirements: 4.1, 4.2, 4.4_
- [x] 5. Verifier: claim types, output caps, interpretation kind; properties stay green
  - _Requirements: 4.4, 5.1, 5.2_
- [x] 6. Prompt-injection tests through `askGhost` with a stub model
  - _Requirements: 4.5_
- [x] 7. Clone hardening and `GIT_TERMINAL_PROMPT=0`
  - _Requirements: 6.1_
- [ ] 8. Surfaces: answer panel badge, unknowns, basis, interpretation label; MCP and CLI text
  - _Requirements: 3.2, 5.2_
