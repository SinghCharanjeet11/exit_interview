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

## The everyday moment
Someone "cleans up" a strange line. It was the fix for a real bug, and the bug comes
back. Exit Interview warns *before* that happens: a change check lists every removed line
that history says was written on purpose, with the issue it settled. This is the feature
to lead with in copy, demos and the video, because every developer has lived it.

## Audience
1. Developers about to commit a clean-up, and reviewers of pull requests.
2. Engineers onboarding onto an unfamiliar codebase.
3. Open-source maintainers inheriting code from departed contributors.
4. Engineering leads who need to see where knowledge is at risk (bus factor).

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
- **Risk is not certainty.** A warning is a reason to look, not a prediction. Priority
  (High / Medium / Low) and evidence quality (Strong / Partial / Weak / Unavailable) are
  separate labels from fixed rules, each with its reason. No percentages, no "safe".
  An empty check says "No historical warning found".
- **Inactive, not departed.** Commit history shows when someone stopped committing, not
  whether they left a job. Say "inactive (no commit in 180 days)" and show the data window.
- **Say what is unknown.** Every answer and warning lists what the history cannot tell.
- **Human control.** Advisory only: no automatic edits, merges or blocks.

## Out of scope (for the hackathon)
Voice synthesis, Slack/Jira ingestion, private-repo OAuth flows, multi-repo search.
