# Requirements: Ask about this answer

## Introduction
After reading an explanation, people are sometimes still unsure. Today they can ask one
free-text question, only when a model is configured, and each question starts from scratch.
This spec adds a short, evidence-bound follow-up conversation about the same lines. It is
not a general chatbot: it can only use the history behind the selected lines, every reply
goes through the same verifier, and the most useful follow-ups are answered from history
without a model at all.

Research behind the decision: `docs/product/follow-up-research.md`.

## Requirement 1: Suggested follow-ups that work without a model
1.1 Under every answer THE SYSTEM SHALL offer suggested follow-ups:
    "Show the whole discussion", "What did the code look like before?",
    "Who reviewed it?" and "What happened before that?".
1.2 Each suggested follow-up SHALL be answered from git and GitHub history by fixed rules,
    without a language model, with every sentence citing a source.
1.3 WHEN history has nothing for a follow-up THE SYSTEM SHALL say so plainly (for example
    "No review of these lines was recorded") instead of guessing.

## Requirement 2: Free-text follow-up questions
2.1 THE SYSTEM SHALL accept a free-text question about the same lines, in model and
    quote-only modes.
2.2 With a model, the reply SHALL be written only from the evidence for these lines, using the
    same untrusted-evidence prompt rules, and SHALL pass the same verifier.
2.3 Without a model, or when the verifier removes every sentence, THE SYSTEM SHALL quote the
    passages from the evidence that share words with the question, labelled as related
    passages, or say that history doesn't answer it.
2.4 Earlier questions in the conversation MAY be given to the model only to resolve words
    like "it" or "that". Earlier model replies SHALL NOT be fed back: every reply is rebuilt
    from the evidence, so a mistake can't carry forward.

## Requirement 3: More evidence, same lines
3.1 Follow-ups SHALL be able to read more of the same history than the first answer: more
    meaningful commits, more comments per thread and longer text per item.
3.2 Sources already shown in the first answer SHALL keep their ids (E1, E2, ...); new sources
    SHALL continue the numbering, so a citation means the same thing across the conversation.
3.3 Follow-ups SHALL NOT read other files, other repositories or anything outside the traced
    history of the selected lines.

## Requirement 4: Limits and safety
4.1 A conversation SHALL have at most 5 follow-ups per selection; the server SHALL refuse
    longer histories.
4.2 Questions SHALL be capped in length and cleaned of control characters; the follow-up
    endpoint SHALL be rate-limited and count as heavy work.
4.3 The model SHALL have no tools and no way to act; repository text stays untrusted data.
4.4 Questions and replies SHALL NOT be stored by the server.
4.5 Replies copied as Markdown SHALL be escaped like every other Markdown we produce.

## Requirement 5: Everywhere the answer is
5.1 The web answer panel, the MCP server (`follow_up` tool) and the CLI (`--more`, `--ask`)
    SHALL offer follow-ups.
5.2 The AI and privacy pages SHALL describe follow-ups accurately.
