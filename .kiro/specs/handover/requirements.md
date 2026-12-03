# Requirements: Knowledge handover and honest ownership

## Introduction
Knowledge at risk shows where knowledge is concentrated, but it does not say what to do
next, and it calls people "Left" when all the data shows is that they stopped committing.
This spec makes the view honest and actionable: inactive instead of departed, a stated data
window, a candidate reviewer per file, and a cited handover note per person.

## Requirement 1: Ownership semantics
1.1 THE SYSTEM SHALL describe contributors with no commit in the window as "inactive" (no
    commit in the 180 days before the latest commit), never as having left a company.
1.2 Every view and tool that shows ownership SHALL state its data window: first and last
    commit dates and the number of commits read.
1.3 Bus factor SHALL be described as concentration of authorship, not as a prediction.

## Requirement 2: Candidate reviewers
2.1 For each file at risk THE SYSTEM SHALL name the active contributor with the largest
    share of its lines as a candidate reviewer, with that share, labelled as a candidate
    based on commits and not as a confirmed expert.
2.2 WHEN no active contributor wrote any of the file THE SYSTEM SHALL say so.

## Requirement 3: Handover note
3.1 For a chosen contributor THE SYSTEM SHALL build a Markdown note with: their active
    period; files where they wrote most of the lines; their documented changes in those
    files (commit, date, linked issues and pull requests with titles); knowledge gaps (files
    they hold with no linked discussion); candidate reviewers; and what the note cannot know.
3.2 Every factual line of the note SHALL link to a commit, issue or pull request.
3.3 The note SHALL be built without a model, from history only.
3.4 People in `.exitinterview-ignore` or the operator's opt-out list SHALL NOT get a note,
    and SHALL NOT be named in other people's notes.
3.5 The note SHALL be available in the People view (preview, copy, download), through
    `POST /api/handover`, through the MCP tool `handover_note`, and in the terminal.
