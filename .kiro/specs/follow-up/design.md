# Design: Ask about this answer

## Core: `packages/core/src/followup.ts`
- `FOLLOW_UP_INTENTS = ["discussion", "before", "reviews", "earlier", "question"]`,
  `MAX_FOLLOW_UPS = 5`.
- `askFollowUp({ repoDir, file, line, endLine?, rev?, gh, llm?, intent, question?, earlier?, extraIgnore? })`
  → `{ intent, answer, evidence, mode, related }`.
  1. Trace the lines as `askGhost` does.
  2. Build the first answer's evidence with the default limits, and a deep set with wider
     limits (8 commits, 20 comments per thread, 4,000 characters per item).
  3. Renumber the deep set: an item with the same kind and URL as a first-answer item keeps
     its id; new items continue after the last first-answer id.
  4. Answer:
     - `discussion`: one quoted sentence per discussion item (issue, pull request, comment,
       review), new items first, at most 8.
     - `before`: from the commit evidence, the lines each meaningful commit removed and added,
       newest first. Quotes come from the commit evidence text, which carries the change.
     - `reviews`: review comments and the pull request they belong to, quoted.
     - `earlier`: one sentence per older meaningful commit (beyond the latest), with its
       subject quoted.
     - `question`: with a model, `buildFollowUpPrompt` (the explain prompt rules plus up to 4
       earlier questions, marked as context only) over `capEvidence(deep)`; then `verifyAnswer`.
       Without a model, or if nothing survives, `relatedPassages(question, deep)`: sentences
       sharing at least two content words with the question, top 3, each quoted and cited,
       and `related: true`.
  5. Every answer goes through `verifyAnswer` against the evidence it cites.
- Returned evidence: only the items cited by the answer, with their stable ids.

## Prompt
`buildFollowUpPrompt` reuses the system rules and evidence formatting of `buildSeancePrompt`.
Earlier questions are listed under "Earlier questions (context only, may be unanswerable)";
earlier replies are never included.

## API
`POST /api/followup { repo, file, line, endLine?, rev?, intent, question?, earlier? }`.
Validation: intent from the list; `question` required for `question`; `earlier` an array of at
most 4 questions. Rate-limited (`followup`, 15 a minute) and run as heavy work. Nothing stored.
Opted-out names masked as in `explain`.

## Web
`AnswerPanel`: the old one-shot form becomes "Still unsure?": the suggested follow-ups as a
list of buttons, a question box, and the conversation below, newest last. Each turn shows the
question, the cited sentences with their source ids, and any new sources. Used suggestions
disappear. After 5 follow-ups the box explains the limit. A new line or range clears the
conversation. Markdown copy includes the conversation, escaped.

## MCP and CLI
- MCP `follow_up({ repo, file, line, endLine?, intent, question? })` → Markdown.
- CLI `npm run why -- owner/repo file 12 --more discussion|before|reviews|earlier` and
  `--ask "question"`.

## Tests
- Core: a temp repo with a stub GitHub (issue, pull request, review, long thread): each intent
  cites only real ids, ids stay stable across the first answer and follow-ups, `before` quotes
  the old line, `reviews` says when there is none, related passages in quote-only mode, a
  prompt-injection comment can't produce an uncited or instructed reply, earlier replies are
  never in the prompt.
- API: validation, the 5-turn limit, rate limit.
- e2e: suggested follow-ups and a free question on a real repository, on desktop and phone.
- Benchmark: follow-up citation validity across scenarios.
