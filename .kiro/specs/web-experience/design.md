# Design: Landing page and explain app

## Visual system
- Warm graphite surfaces with one amber accent. Amber always means "this line, this
  answer, understood": the selected line, citations, the main button, focus rings.
- Tokens: `--bg #100f0e`, `--surface #191816`, `--raised #211f1c`, `--line #2d2a26`,
  `--text #efebe5`, `--muted #9a938a`, `--amber #f0a63a`, `--amber-ink #1c1204`,
  `--ok #7cc49a` (still active), `--risk #e58a6f` (has left).
- Geist for text and headings, Geist Mono for code, SHAs and numbers. 8px radius on
  controls, 12px on panels. No glass, glow or gradients outside the story films.

## Landing page: "Sam's first week"
Order: hero → story (six scenes) → try it on a real file → every sentence has a source →
knowledge at risk → works inside Kiro → what it is built from → call to action, questions.

- **Hero.** Copy on the left. On the right, the Flow still of Sam in amber light with a real
  recorded answer card overlapping its lower-left corner.
- **Story.** A sticky stage plays the current scene's loop and crossfades between scenes;
  the scroll position only chooses the scene (no video scrubbing, so normal encodes work
  in every browser). The copy column carries the real UI for each scene: a blame row, a
  team chat, the commit rewind, the cited answer, the call to action. The room moves from
  cold blue-grey (confused) to amber (understood).
- **Below 900px or with reduced motion,** scenes stack as cards with a still image.
- **Assets.** `public/story/scene-N.webp` (1600px still, about 150 KB) and
  `public/story/scene-N.mp4` (1280px loop, under 1.5 MB). Loops are made in Flow with the
  same image as start and end frame, so they repeat without a jump. Sam is created once as a
  Flow character and used as an ingredient in every shot.

## Explain app
- **Start screen** at `/app` without a repository: repository box, example chips, recent
  repositories from `localStorage`.
- **Opening:** `/api/repo?stream=1` returns NDJSON stage events
  (`check` with the size from GitHub → `clone` → `files` with the real count → `done`).
  The client falls back to the plain JSON response if streaming fails.
- **Workspace:** top bar (brand · repository pill · view switcher · copy link), file tree
  with at-risk marks, code pane with sugar-high colouring and keyboard selection, answer
  panel with in-place progress, cited answer, source cards, commit timeline and take-away
  actions (copy as Markdown, copy link).
- **Knowledge at risk:** three summary numbers, then files as rows with a share bar, a
  bus-factor badge and author initials; a filter for files one person holds.
- **People:** one row per contributor with an activity bar on the repository's timeline.
- **Narrow screens:** Files / Code / Answer tabs.

## Server
Next.js App Router; API routes run the core engine on the server: `/api/repo`,
`/api/file`, `/api/explain`, `/api/contributors`.
