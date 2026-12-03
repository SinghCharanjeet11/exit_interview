# Requirements: Ranges, compare links and reviewer feedback

## Requirement 1: Explain a range
1.1 THE SYSTEM SHALL explain a range of lines (at most 80) with the same trace, evidence,
    verifier and assessment as a single line.
1.2 In the code view, Shift+click or Shift+↑/↓ SHALL extend the selection; the answer SHALL
    name the range.
1.3 The API, MCP `explain_line` and the CLI SHALL accept an optional end line.

## Requirement 2: Compare links
2.1 Before you merge SHALL accept `https://github.com/{owner}/{repo}/compare/{a}...{b}` and
    `{a}...{b}`.
2.2 THE SYSTEM SHALL fetch both refs into a private namespace and SHALL compare `b` with
    the explicit merge base of `a` and `b`. WHEN a ref cannot be fetched it SHALL say which.
2.3 Refs SHALL be validated (no options, no `..`, length and character limits).

## Requirement 3: Reviewer feedback
3.1 Each warning SHALL offer Useful, Noisy, Incorrect and Missing context, with an
    optional reason of at most 280 characters.
3.2 THE SYSTEM SHALL store only: repository, pull request or range, writing commit, policy
    version, verdict, reason and time. No IP address, no code, no names.
3.3 Storage SHALL be capped in size and rate limited; the privacy page SHALL say exactly
    what is kept.
