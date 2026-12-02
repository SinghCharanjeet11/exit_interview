# Requirements: Before you delete it (change check)

## Introduction
Most code that looks strange is strange for a reason: a browser bug, a customer
incident, a review comment. The reason lives in history, and it is lost the moment
someone "cleans up" the line. Exit Interview already knows the reason behind a line.
This feature turns that around: given a change (a pull request or the uncommitted
edits in a working tree), it warns about every removed or rewritten line that was
written for a documented reason, before the change lands.

## Requirement 1: Read a change
**User story:** As a reviewer, I want to give Exit Interview a pull request link, so that
I can see what history the change is about to erase.

### Acceptance criteria
1.1 WHEN a GitHub pull request URL or "owner/repo#N" is given THE SYSTEM SHALL fetch the
    pull request's head commit into the cached clone and compare it with the merge base
    of the default branch.
1.2 WHEN a local repository path is given without a pull request THE SYSTEM SHALL compare
    the working tree (staged and unstaged edits) with HEAD.
1.3 THE SYSTEM SHALL read only lines that exist at the base revision and are removed or
    replaced by the change. Pure additions SHALL NOT be checked.
1.4 THE SYSTEM SHALL skip binary files, deleted generated files (lock files, build
    output, minified code) and files over 5,000 lines.
1.5 THE SYSTEM SHALL check at most 60 removed lines across at most 12 files, and SHALL
    report how many lines were left unchecked.

## Requirement 2: Find the reason behind each removed line
**User story:** As a developer, I want each removed line traced to the commit that wrote
it, so that only real reasons raise a warning.

### Acceptance criteria
2.1 FOR each removed line THE SYSTEM SHALL trace the line at the base revision and skip
    noise commits, as in the line-tracing spec.
2.2 THE SYSTEM SHALL group removed lines that share the same writing commit into one
    finding.
2.3 THE SYSTEM SHALL consider a finding documented WHEN the writing commit references an
    issue or pull request, OR its message has a body of at least 40 characters.
2.4 THE SYSTEM SHALL ignore lines that are blank or only punctuation.
2.5 WHEN GitHub is reachable THE SYSTEM SHALL attach the title of each referenced issue or
    pull request to the finding.

## Requirement 3: Warn without crying wolf
**User story:** As a reviewer, I want a short list of warnings I can trust, so that I read
them instead of ignoring them.

### Acceptance criteria
3.1 THE SYSTEM SHALL list documented findings first, ordered by the number of linked
    issues and pull requests, then by the number of lines.
3.2 THE SYSTEM SHALL state how many removed lines were checked and found to carry no
    documented reason.
3.3 Every warning SHALL link to the writing commit and to each referenced issue or pull
    request. No warning SHALL contain text that is not quoted from history or generated
    from structured fields.
3.4 Contributors listed in `.exitinterview-ignore` or the operator opt-out list SHALL be
    shown as "a contributor who opted out".

## Requirement 4: Where it runs
**User story:** As a developer using Kiro, I want the warning while I am editing, so that
I learn the reason before I commit.

### Acceptance criteria
4.1 THE MCP server SHALL expose `check_change` taking a repository and an optional pull
    request.
4.2 A Kiro agent hook SHALL run `check_change` on the workspace when a source file is
    saved and report any documented finding in chat.
4.3 The web app SHALL offer a "Review a change" view that accepts a pull request link and
    shows each finding with a button that explains the line at the base revision.
4.4 THE Kiro power SHALL include a `review-change` skill.
