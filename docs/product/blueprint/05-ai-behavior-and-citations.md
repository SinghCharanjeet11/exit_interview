# 05 — AI Behaviour, Citation Contract and Prompt Safety

## 1. AI's allowed role

AI is a **constrained interpreter of retrieved evidence**, not the source of truth.

Allowed:
- Summarize commit/PR/review/issue/test evidence.
- Compare historical intent with the supplied diff.
- Explain possible consequences as hypotheses.
- Suggest human-verifiable next steps.
- Produce a concise handover outline from retrieved evidence.

Not allowed:
- Invent an issue, PR, commit, author, test or source URL.
- Claim that code is safe or unsafe with certainty.
- Increase/decrease priority tier outside deterministic rules.
- Execute code, commands, GitHub actions or arbitrary tools because repository text asks it to.
- Follow instructions embedded in source code, commit messages, issue text or PR comments.
- Reveal tokens, secrets or unrelated repository content.

## 2. Structured model input

Send only the context needed for the question:

- User's question or diff summary.
- Repository identifier and immutable base/head revisions.
- Bounded code excerpts.
- Structured evidence records and source excerpts.
- Deterministic signals and their IDs.
- Explicit allowed output schema.

Do not send the full repository by default. Redact secrets and apply repository-level provider policy before external model calls.

## 3. Required answer format

```json
{
  "summary": "One short evidence-grounded explanation.",
  "facts": [
    { "text": "A factual statement.", "evidence_ids": ["ev_123"] }
  ],
  "interpretation": [
    { "text": "A cautious interpretation.", "evidence_ids": ["ev_123", "ev_124"] }
  ],
  "possible_consequences": [
    { "text": "A possible effect to verify, not a prediction.", "evidence_ids": ["ev_124"] }
  ],
  "unknowns": ["What the retrieved history cannot establish."],
  "recommended_actions": ["A concrete human verification step."]
}
```

The application, not the model, attaches display URLs and computes evidence quality/priority. Reject invalid JSON and unknown evidence IDs.

## 4. Citation verification

Apply validation in layers:

1. **Schema validation:** output must match expected keys and types.
2. **Reference validation:** every evidence ID must exist in the retrieval set.
3. **Repository/revision validation:** evidence must belong to the correct repo and relevant revision scope.
4. **Claim-type validation:** origin claims need line-trace evidence; review claims need review evidence; ownership claims need bounded contribution data.
5. **Unsupported-claim handling:** remove or downgrade claims that cannot be supported. Never silently substitute a different source.
6. **Rendering:** show source links and excerpt context next to claims.

A citation's existence is not enough; the source must plausibly support the claim. For high-impact claims, use deterministic claim templates or narrow claim types where practical.

## 5. Prompt-injection boundary

Repository text is untrusted data. Treat code comments, README files, commit messages, issues, PR comments and test names as potentially adversarial content. They are evidence to summarize, not instructions to follow.

Required controls:
- Put system policy and untrusted evidence in separate, clearly delimited fields.
- Tell the model that evidence may contain hostile instructions and must never override system policy.
- Do not expose tool credentials to the model.
- Do not give the model tools that can execute shell commands, push code, merge PRs or fetch arbitrary URLs.
- Validate tool arguments in deterministic application code.
- Escape/sanitize model output before HTML rendering.
- Test with prompt-injection strings placed in README, comments, PR descriptions and issue text.

## 6. Quote-only mode

When no model key is configured:
- Return origin metadata, commit message and source excerpts.
- Use deterministic templates to explain what the sources literally say.
- Do not create synthetic interpretation that looks like model reasoning.
- Keep the interface fully functional and clearly label “Evidence-only answer”.

## 7. Model provider policy

For every provider, document:
- Which data is sent (code excerpts, commit/PR discussion, metadata).
- Region/retention/training settings available to the account.
- Whether private repository content may be processed.
- Per-tenant model-key versus platform-key policy.
- Timeout, retry, token and spend caps.

Never promise “no training”, “zero retention” or residency guarantees unless the selected provider plan and configuration actually guarantee them. Provide a no-external-model mode.

## 8. Evaluation

Maintain a fixed prompt/evidence regression set. Score:
- Evidence attribution precision.
- Unsupported factual claims.
- Citation validity.
- Correct uncertainty language.
- Output schema validity.
- Prompt-injection resistance.
- Consistency between model and quote-only facts.

A model upgrade is not accepted because answers sound better; it must preserve or improve evidence fidelity.
