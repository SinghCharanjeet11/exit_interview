# Build diary

Short, dated notes for the Kiroween write-up: what we built, which Kiro feature helped,
and what went wrong.

## 2026-11-12
- Chose the idea and category (Frankenstein). Wrote steering docs first: product, tech,
  structure, and a citation-rules file scoped to the prompt and verifier sources.
- Wrote the first spec (`line-tracing`) with EARS-style acceptance criteria before any code.
- Added three agent hooks: run core tests on save, citation guard, build diary.
- Core tracing engine: `git log -L` parsing with control-character separators, noise
  classification and issue-reference parsing. Property-based tests caught a false
  positive: an anchor inside a URL (`/page#12`) was parsed as issue #12. Fixed by
  requiring the reference to start at whitespace or punctuation.
- Evidence and verification: GitHubClient with memory and disk cache, evidence bundle
  (commit → PR → reviews → linked issues) and the citation verifier. Property tests for
  the verifier encode every rule in `steering/citations.md`, including idempotence and
  "quotes must exist in the cited source".
- Second spec (`ghosts-and-seance`): ghost profiles, haunted files with a bus-factor
  score, repo cache and the full `askGhost` flow. Added an extractive fallback so the
  séance works with no model configured, and a property test proving that fallback
  always passes the citation verifier.
- First real-repo test (expressjs/cors, no token). Found two quality issues and fixed them:
  quote-style and declaration-splitting lint commits were treated as intent, and the
  offline answer led with a loosely related issue. Evidence now records which traced
  commit it came from, and answers lead with the commit that wrote the current line.
  The séance now surfaces the real reason: a reviewer asking "Why not use the `vary` module?"
- MCP server with four tools (`ask_ghost`, `trace_line`, `haunted_files`, `list_ghosts`),
  registered in `.kiro/settings/mcp.json` so Kiro can ask the ghost about the workspace
  it has open. Tested with a real MCP client over stdio. `npm audit` flagged the first
  MCP SDK and zod versions; upgraded both, production dependencies now report 0 issues.
- Landing page. Dealt an art direction with the design skill ("The product performs",
  black and crimson) instead of choosing a familiar layout. The hero is a working séance
  on expressjs/cors with real recorded answers, and a 3D planchette modelled on an 1865
  museum piece glides to the selected line. The design inspector found 3 failures
  (monospace outside code, two empty screens from a lazy-loaded image, a three-line
  heading); all fixed, 0 failures remain.
- Séance app: three-pane workspace (files, code with the planchette, séance panel) plus
  haunted-files and ghost views, backed by four API routes that run the core engine.
  Clones are deduplicated per repository, oversized repositories are refused before
  cloning, path tricks are rejected, and contributor emails never reach the browser.
- 3D pass after feedback that the page still felt flat. The hero is now a WebGL séance:
  the real file is drawn onto a board, candles flicker, an ectoplasm shader rises from the
  asked line and the camera follows the mouse and the scroll. Added a pinned "thread"
  flight through the real evidence and a 3D graveyard of haunted files. Two bugs found
  in the browser: `overflow-x: hidden` on body silently broke the sticky stages (fixed
  with `overflow-x: clip`), and two stacked GSAP `from()` tweens left cards invisible.
- Reset the landing page direction after feedback: dropped the Halloween decoration and
  wrote a frame-by-frame storyboard first ("Strata": a file's history as glass layers).
  Generated the product films and key visuals in Google Flow (Omni 1.2 Flash video,
  Nano Banana 2.1 stills): an empty desk at dusk, glass strata of code, an engineer
  handover, and two top-down desk key visuals for the Devpost thumbnail.
- Chunky rebuild of the landing page from the approved storyboard. Generated six 3D clay
  renders in Google Flow, then sampled each render's background colour and used those as
  the page palette so every image sits seamlessly in its block. The hero is a WebGL stack
  of eight real versions of expressjs/cors lib/index.js; picking a line slides out the
  version that wrote it. A stale dev server once served old module exports after the
  rename; the production build was fine, a restart fixed it.
