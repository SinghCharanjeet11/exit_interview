---
inclusion: always
---

# Product: Exit Interview

## One line
Ask the ghost of the developer who wrote the code.

## Problem
When engineers leave a team or an open-source project, the reasons behind their code
leave with them. New contributors find a strange retry loop, a magic constant or a
disabled test and nobody can say why it exists. The answer usually *does* exist — buried
in a commit message, a pull-request review, or the issue that triggered the change.

## Audience
1. Engineers onboarding onto an unfamiliar codebase.
2. Open-source maintainers inheriting code from departed contributors.
3. Engineering leads who need to see where knowledge is at risk (bus factor).

## Core promise
Every sentence the ghost says is backed by a citation to a real commit, PR, review
comment or issue. No evidence means no answer: "the spirits are silent".

## Experience principles
- **Why, not what.** Code explainers describe what code does. We explain why it is
  the way it is, using the history.
- **Evidence first.** The evidence trail is always one click away and visually
  connected to the sentence it supports.
- **Spooky serves function.** The séance metaphor maps to real concepts: ghosts are
  departed contributors, haunted files are bus-factor risk, silence is missing evidence.
- **Respect people.** Speak only from public history, label answers as AI summaries,
  never clone voices, honour `.exitinterview-ignore` opt-outs.

## Out of scope (for the hackathon)
Voice synthesis, Slack/Jira ingestion, private-repo OAuth flows, multi-repo search.
