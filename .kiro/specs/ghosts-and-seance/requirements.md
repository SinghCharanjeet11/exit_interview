# Requirements: Ghosts, haunted files and the séance

## Requirement 1: Ghost profiles
**User story:** As an engineer, I want to know who shaped this codebase and who has left,
so that I know whose reasoning is at risk of being lost.

1.1 THE SYSTEM SHALL list contributors with first commit, last commit, commit count,
    lines added and their top files.
1.2 THE SYSTEM SHALL mark a contributor as departed WHEN their last commit is more than
    N days (default 180) older than the repository's newest commit.
1.3 THE SYSTEM SHALL exclude bot accounts.
1.4 THE SYSTEM SHALL merge identities that share an email address.

## Requirement 2: Haunted files
**User story:** As an engineering lead, I want a map of files mostly written by people
who have left, so that I can plan knowledge transfer.

2.1 FOR each file present at HEAD THE SYSTEM SHALL compute the share of added lines
    written by departed contributors.
2.2 THE SYSTEM SHALL compute a bus factor: the fewest authors whose combined lines
    exceed half the file's added lines.
2.3 THE SYSTEM SHALL rank files by departed share, then by size.

## Requirement 3: Ask the ghost
**User story:** As an engineer, I want to ask a question about a line and get a cited answer.

3.1 WHEN asked about a line THE SYSTEM SHALL trace it, build evidence, ask the model and
    verify the answer.
3.2 WHEN no model is configured THE SYSTEM SHALL return an extractive answer built only
    from evidence titles, every sentence cited.
3.3 THE SYSTEM SHALL identify the speaking ghost as the author of the latest meaningful commit.
3.4 THE SYSTEM SHALL read opt-outs from `.exitinterview-ignore` at the repository root.

## Requirement 4: Repository cache
4.1 THE SYSTEM SHALL accept only `owner/repo` slugs made of GitHub-legal characters.
4.2 THE SYSTEM SHALL clone a repository once and fetch updates at most every 10 minutes.
