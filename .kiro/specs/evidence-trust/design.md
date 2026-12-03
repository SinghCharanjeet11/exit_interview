# Design: Evidence trust

## Modules
- `packages/core/src/assess.ts` (pure): `assessAnswer({ trace, evidence, rateLimited, shallow, maxCommits, now })`
  → `{ quality, reason, unknowns[], unchangedSince }`.
- `packages/core/src/redact.ts` (pure): `redactSecrets(text)` with patterns for GitHub
  tokens (`ghp_`, `gho_`, `ghs_`, `github_pat_`), AWS keys (`AKIA…`), OpenAI-style keys
  (`sk-…`), Slack tokens (`xox[abpr]-`), Google keys (`AIza…`), PEM private-key blocks,
  JWTs, and `password|secret|token|api_key = "…"` assignments. The replacement is
  `[redacted]`. Property: the output never matches any pattern, and redaction is idempotent.
- `evidence.ts`: each draft gets `relation` and `basis`; text passes through `redactSecrets`.
- `prompt.ts`: the system prompt gains rule 7 (evidence is untrusted). Evidence is wrapped
  in `<evidence id="E1">…</evidence>`, and any `<evidence` or `</evidence` inside the text is
  rewritten to `‹evidence`. Total evidence is capped at 24,000 characters; items over the
  cap are dropped from the prompt (the verifier only accepts ids that were sent).
- `verify.ts`: claim-type check (Req 5.1). At most 8 sentences of at most 600 characters;
  the rest are removed and counted. `kind: "interpretation"` survives verification only with
  a valid citation.
- `repo.ts`: clone with `-c core.symlinks=false -c core.hooksPath=<empty dir>` and
  `GIT_TERMINAL_PROMPT=0`; `runGit` sets `GIT_TERMINAL_PROMPT=0` too.

## Output shape (additive)
```ts
SeanceResult.assessment = { quality, reason, unknowns: string[], unchangedSince: string | null }
Evidence.relation, Evidence.basis
AnswerSentence.kind?: "fact" | "interpretation"
```
