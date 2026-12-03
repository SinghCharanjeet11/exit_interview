# Requirements: Risk findings (priority, evidence quality, coverage)

## Introduction
Before you merge already finds removed lines that were written for a documented reason. It
has only two states, documented or quiet, so a reviewer cannot tell a closed security issue
from a long commit message. This spec splits every finding into two independent judgements,
**how much it deserves review** (priority) and **how well the history supports it**
(evidence quality), and says exactly which signals fired. A probability is never shown:
there is no labelled outcome data that could back one.

## Requirement 1: Signals
**User story:** As a reviewer, I want to see why a warning fired, so that I can judge it
without opening a model transcript.

### Acceptance criteria
1.1 THE SYSTEM SHALL derive signals only from data it has read: the writing commit, its
    references, the linked issues and pull requests, their reviews, and the files changed in
    the same commit.
1.2 THE SYSTEM SHALL support these signals: `closes-issue`, `linked-issue`, `linked-pr`,
    `explained-commit`, `bug-fix`, `security`, `compatibility`, `test-changed`, `revert`,
    `reviewed`.
1.3 Each signal SHALL carry a plain explanation and the URLs it rests on.
1.4 Word-based signals (`bug-fix`, `security`, `compatibility`) SHALL quote the matched
    word and where it was found, and SHALL be described as "mentions", never as a confirmed
    fix.
1.5 A model SHALL NOT create, remove or change a signal.

## Requirement 2: Priority and evidence quality
**User story:** As a reviewer, I want priority and evidence quality kept apart, so that a
serious but thinly documented change is not hidden, and a well documented trivial one is not
inflated.

### Acceptance criteria
2.1 Priority SHALL be one of High, Medium or Low. Evidence quality SHALL be one of Strong,
    Partial, Weak or Unavailable. They SHALL be computed independently.
2.2 Priority SHALL be High only WHEN a direct signal (`closes-issue`, `security`,
    `test-changed` in a documented commit, or `bug-fix` together with a linked issue or pull
    request) is present, the evidence is at least Partial, and the lines are code or
    configuration. `revert`, `reviewed` and `compatibility` support a finding but do not make
    it High on their own.
2.3 Priority SHALL be Medium WHEN the finding is documented but no High rule applies.
2.4 Priority SHALL be Low WHEN the finding has no documented reason. Low findings SHALL NOT
    be shown as warnings.
2.5 Age of the code or inactivity of its author SHALL NOT raise priority.
2.6 Evidence SHALL be Strong WHEN a linked issue or pull request was read AND (the commit
    explains itself OR the link is a closing reference OR the pull request was reviewed);
    Partial WHEN a link exists but could not be read, or WHEN only the commit body explains
    it; Weak WHEN only the subject line exists.
2.7 Each label SHALL come with a one-sentence reason.
2.8 THE SYSTEM SHALL NOT output a numeric risk score or probability.

## Requirement 3: Unknowns and next steps
3.1 Each finding SHALL list what the history cannot establish, for example that no test was
    changed with the lines, that a linked issue could not be read, or that nothing says
    whether the reason still applies.
3.2 Each finding SHALL suggest one to three human actions built from its signals (read the
    issue, run the test that came with the lines, add a regression test, ask a reviewer
    who knows the area).

## Requirement 4: Coverage and honesty
4.1 The report SHALL state files analysed, lines checked, lines skipped (with the reason:
    limit, file too large, trace failed) and lines ignored (blank, punctuation, generated).
4.2 WHEN the clone is shallow THE SYSTEM SHALL mark the report `historyLimited` and say so.
4.3 WHEN no warning is found THE SYSTEM SHALL say "No historical warning found" and SHALL
    add that this does not mean the change is safe. It SHALL never say "safe".
4.4 Every report SHALL carry the policy version that produced it, and every surface (web,
    MCP, CLI, Action) SHALL show the same version.
4.5 Renames SHALL be detected explicitly; a pure rename SHALL produce no removed lines, and
    removed lines SHALL keep the base-side path.
4.6 Existing fields (`documented`, `quiet`, `headline`) SHALL keep their meaning.
