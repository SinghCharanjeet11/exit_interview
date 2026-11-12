# Requirements: Line tracing and evidence

## Introduction
Given a repository, a file and a line number, Exit Interview must find the commits that
genuinely explain that line, skip noise, and collect the pull requests, reviews and
issues connected to those commits into a numbered evidence bundle.

## Requirement 1: Trace a line through history
**User story:** As an engineer reading unfamiliar code, I want to see every meaningful
change to a line, so that I can understand how it came to be.

### Acceptance criteria
1.1 WHEN a valid file path and line number are given THE SYSTEM SHALL return the
    commits that changed that line, newest first.
1.2 WHEN the file path points outside the repository THE SYSTEM SHALL reject the request.
1.3 WHEN the line number is less than 1 or greater than the file's line count THE SYSTEM
    SHALL reject the request with a clear error.
1.4 THE SYSTEM SHALL identify the origin commit (oldest meaningful change) and the latest
    meaningful change.

## Requirement 2: Skip noise commits
**User story:** As an engineer, I want formatting and rename commits ignored, so that the
answer points to the change that carried intent.

### Acceptance criteria
2.1 THE SYSTEM SHALL treat merge commits as noise.
2.2 THE SYSTEM SHALL treat a commit as noise WHEN its change to the traced line differs
    only in whitespace.
2.3 THE SYSTEM SHALL treat a commit as noise WHEN its subject matches formatting, lint,
    rename, move, dependency-bump or typo patterns AND the line's tokens are unchanged.
2.4 WHEN every commit is noise THE SYSTEM SHALL fall back to the blame commit.

## Requirement 3: Collect evidence from GitHub
**User story:** As an engineer, I want the PR discussion and the issue behind a change,
so that I can see the reasoning, not just the diff.

### Acceptance criteria
3.1 FOR each meaningful commit THE SYSTEM SHALL fetch the pull requests that contain it.
3.2 FOR each pull request THE SYSTEM SHALL fetch its description, review comments and
    discussion comments.
3.3 THE SYSTEM SHALL parse closing keywords (`fixes`, `closes`, `resolves` and their
    variants) and plain `#123` references, and fetch the referenced issues.
3.4 THE SYSTEM SHALL cache every GitHub response so that repeated questions do not
    repeat network calls.
3.5 WHEN the GitHub API is unavailable or rate-limited THE SYSTEM SHALL still return
    commit-only evidence.

## Requirement 4: Numbered evidence bundle
**User story:** As the explanation engine, I need a compact, numbered bundle, so that the
model can cite sources and the verifier can check them.

### Acceptance criteria
4.1 THE SYSTEM SHALL assign each evidence item a unique id `E1..En`.
4.2 THE SYSTEM SHALL record kind, author, date, URL and text for each item.
4.3 THE SYSTEM SHALL truncate each text to a configurable maximum length.
4.4 THE SYSTEM SHALL exclude items whose author is listed in `.exitinterview-ignore`.

## Requirement 5: Verified answers
**User story:** As a user, I want every sentence backed by evidence, so that I can trust
the answer.

### Acceptance criteria
5.1 THE SYSTEM SHALL remove sentences with no valid citation.
5.2 THE SYSTEM SHALL strip citation ids that are not in the bundle.
5.3 WHEN no sentence survives THE SYSTEM SHALL return the silent answer.
5.4 Verification SHALL be idempotent.
