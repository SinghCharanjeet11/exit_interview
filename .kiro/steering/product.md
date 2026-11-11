---
inclusion: always
---

# Product: Exit Interview

## One line
Know why every line of code exists.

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
Every sentence in an answer is backed by a citation to a real commit, PR, review
comment or issue. No evidence means no answer, stated plainly.

## Experience principles
- **Why, not what.** Code explainers describe what code does. We explain why it is
  the way it is, using the history.
- **Evidence first.** The evidence trail is always one click away and visually
  connected to the sentence it supports.
- **Visuals come from the mechanism.** A file's history is shown as layers in time; the
  answer is the layer where a line was written. No decoration for its own sake.
- **Respect people.** Use only public history, label answers as summaries,
  never clone voices, honour `.exitinterview-ignore` opt-outs.

## Out of scope (for the hackathon)
Voice synthesis, Slack/Jira ingestion, private-repo OAuth flows, multi-repo search.
