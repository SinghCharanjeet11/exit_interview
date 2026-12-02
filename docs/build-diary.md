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
- Third landing page direction: a dark page built around one Google Flow orb, with the three
  sources behind line 12 (commit, PR, issue) floating around it. A "rewind" demo replaced the
  WebGL stack: choose a line and the page steps back through every commit that touched it,
  striking through formatting-only commits, until it reaches the one that wrote it.
- Brand: an E made of three lines of code and a slash, typed out once on load.
- Removed a terminal-style trace card from the hero; it repeated the rewind demo below it.
- Typography: Instrument Serif for headlines (highlighted words in italic), Geist for text
  and Geist Mono for code, self-hosted through next/font so text no longer waits on a
  third-party stylesheet.
- Navigation bug: the highlighted link was driven by "which section entered the middle band",
  so sections without a link kept a stale highlight after a jump. It now follows the last
  linked section whose top has passed mid-screen.
- Offline answers rewritten. They used to read like a log of dated quotes. They now lead
  with one plain sentence: who wrote the line, when, and which issue or pull request it
  settled, then the most useful voices from the discussion. Release notes and thank-yous
  only fill in when nothing better is left. A new property test feeds random mixes of
  evidence kinds, "PR #12:" prefixes and quote marks through it and checks the verifier
  never has to remove a sentence. If a model reply is emptied by the verifier, the
  offline answer is used instead of showing nothing.
- Deployment: Dockerfile with git and Node, and a Render blueprint.
- Packaged the MCP server as a Kiro power (Agent Plugins format) with three skills:
  explain a line, knowledge at risk, and a cited handover note for someone who is leaving.
- Removed the patterns that make a page read as generated: no glass or blur, no gradient
  backgrounds, no colored accent borders on cards, no fade-ins on scroll, no cursor-following
  tilt, no labels above headlines, no em dashes, and no serif italic accents. Headlines moved
  from Instrument Serif to Schibsted Grotesk. The six parts became a numbered list instead of
  icon cards, secondary text contrast went above 4.5:1, and spacing snapped to one scale.

## 2 December 2026: Before you merge

- Looked again at what the project asks of people. "Why does this line exist?" is a question
  most developers ask now and then. The moment almost everyone has lived through is the other
  way round: a clean-up deletes a strange line, and the bug it fixed comes back. The engine
  already knew the reason behind each line, so the new feature turns it around.
- Spec first: `.kiro/specs/change-check` (requirements, design, tasks) before any code.
- `diff.ts` reads removed lines and their base-side line numbers from `git diff -U0`. Its
  property test compares against real `git diff --no-index` output on random edits, so it
  holds for alignments nobody would write by hand.
- `change.ts` groups removed lines by `git blame -w`, traces one line per group at the base
  revision, splits a group again when its shared blame commit was only formatting, and keeps
  findings whose writing commit links an issue or PR or explains itself. Code is ranked above
  tests, config and docs, after a scan of cors's merged pull requests showed README edits
  crowding out real warnings.
- A pull request that was merged with a merge commit has its head inside the default branch,
  so the first version compared it with itself and found nothing. It now compares with the
  merge's first parent.
- Surfaces: MCP `check_change`, a Kiro hook that runs it on save, a `review-change` skill in the
  power, a "Before you merge" view in the app with the full cited story at the base revision,
  a landing section built from a real check of expressjs/cors#35, and a GitHub Action.
