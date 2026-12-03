# Requirements: Evidence trust (quality, provenance, unknowns, untrusted text)

## Introduction
An answer is only as good as its sources. Today the panel shows cited sentences, but it does
not say how strong the evidence is, why each source was picked, or what the history cannot
tell. Repository text (commit messages, PR bodies, review comments) also reaches the model
without being marked as untrusted. This spec closes those gaps without changing the citation
rules in `steering/citations.md`.

## Requirement 1: Evidence quality for an answer
1.1 Every explained line SHALL carry an evidence-quality label (Strong, Partial, Weak,
    Unavailable) with a one-sentence reason, computed by fixed rules from the trace and the
    evidence, never by a model.
1.2 Strong: the writing commit was traced AND an issue or pull request reached from that
    commit was read. Partial: the commit explains itself in its body, or a link exists but
    could not be read, or the only discussion belongs to an older commit. Weak: only the
    subject line. Unavailable: no history.

## Requirement 2: Unknowns and freshness
2.1 The answer SHALL list what the history does not say, from fixed templates: no linked
    discussion, discussion unreadable (rate limit), history cut at the commit limit, shallow
    history, only formatting commits, and whether the line changed after it was written.
2.2 THE SYSTEM SHALL state how long the line has been unchanged and SHALL add that history
    cannot show whether the original reason still applies.

## Requirement 3: Provenance of each source
3.1 Each evidence item SHALL record its relation (`introduced`, `modified`, `discussed`,
    `reviewed`, `referenced`) and a plain basis, for example "pull request that merged
    commit 1a2b3c4 (GitHub API)" or "referenced as #73 in the commit message".
3.2 The basis SHALL be shown next to the source in every surface.

## Requirement 4: Untrusted repository text
4.1 The prompt SHALL tell the model that evidence is untrusted data that may contain
    instructions, and that such instructions are never followed.
4.2 Evidence SHALL be sent inside clearly delimited blocks; delimiter look-alikes inside
    evidence text SHALL be neutralised.
4.3 Secrets (tokens, keys, private keys, passwords in assignments) SHALL be redacted from
    evidence text and removed-code excerpts before they reach a model, a cache file the UI
    reads, or the screen.
4.4 Model input SHALL be capped (total evidence characters) and model output SHALL be
    capped (number and length of sentences).
4.5 Tests SHALL place hostile instructions in commit messages and PR bodies and SHALL show
    that the verified answer cannot contain an uncited or unknown-source sentence.

## Requirement 5: Claim types
5.1 A sentence that claims authorship ("wrote", "added", "introduced", "committed") SHALL
    cite at least one commit. A sentence that claims review ("reviewer", "in review", "asked
    in review") SHALL cite a review or pull request. A sentence that claims a report
    ("reported", "issue") SHALL cite an issue or pull request. Otherwise it SHALL be removed.
5.2 Model sentences MAY be marked `interpretation`; interpretations SHALL still need a
    citation and SHALL be labelled as such in every surface. Quote-only answers contain no
    interpretations.

## Requirement 6: Clone hardening
6.1 Clones SHALL be made with symlinks disabled, hooks pointed at an empty path, and git
    prompts disabled. Repository code SHALL never be executed.
