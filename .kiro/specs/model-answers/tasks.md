# Tasks: Model-written answers, status and a terminal command

- [x] 1. Model-path tests in `packages/core/test/seance.model.test.ts`
  - [x] 1.1 Stub model returning a valid cited answer → `model` mode, sentences kept
  - [x] 1.2 Unknown citation → sentence removed, `removed` counts it
  - [x] 1.3 Invalid JSON and fully-removed answers → `extractive` fallback
  - _Requirements: 4.1, 4.2, 4.3, 4.4_
- [x] 2. `GET /api/status` route and `apps/web/tests/api/status.test.ts`
  - _Requirements: 1.1, 1.2, 1.3, 1.4_
- [x] 3. `ModeChip` in the app top bar, with an e2e check
  - _Requirements: 2.1, 2.2, 2.3, 2.4_
- [x] 4. `scripts/why.ts` and the root `npm run why` script
  - [x] 4.1 Text output with citations and sources
  - [x] 4.2 `--json`, usage errors (exit 2), tracing errors (exit 1)
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_
- [ ] 5. Turn on a real model: put a key in `.env` (never committed), ask about
      `expressjs/cors` `lib/index.js` line 12 in the app and with `npm run why`, and confirm every
      sentence still carries a citation. Then tick task 8 in `.kiro/specs/web-experience/tasks.md`.
  - _Requirements: 1.1, 3.1_
