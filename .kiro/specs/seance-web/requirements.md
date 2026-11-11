# Requirements: Landing page and séance web app

## Requirement 1: The landing page performs the product
**User story:** As a judge or developer arriving on the site, I want to try a real séance
within five seconds, so that I understand the product without reading about it.

1.1 THE first screen SHALL show a working séance on a real open-source file.
1.2 WHEN a visitor selects a recorded line THE SYSTEM SHALL move the 3D planchette to it
    and show the cited answer recorded from that repository's real history.
1.3 WHEN a visitor selects a line with no recording THE SYSTEM SHALL say so plainly and
    link to the app for that line.
1.4 THE demo data SHALL be produced by `scripts/build-demo-data.ts`, never written by hand.
1.5 WHEN the visitor prefers reduced motion THE planchette SHALL move without animation.
1.6 THE page SHALL credit every archival picture.

## Requirement 2: The séance app
**User story:** As a developer, I want to open any public repository, browse its files,
pick a line and get a cited answer.

2.1 THE app SHALL accept `owner/repo` or a GitHub URL.
2.2 THE app SHALL list files, show the selected file with line numbers, and let the user
    select a line.
2.3 WHEN a line is selected THE SYSTEM SHALL call `/api/seance` and render the answer, the
    evidence trail and the line's history with noise marked.
2.4 THE app SHALL show the haunted-files map and ghost roster for the repository.
2.5 Errors (bad slug, missing file, rate limit) SHALL be explained with what to do next.

## Requirement 3: Quality bar
3.1 The landing page SHALL pass the design inspector with zero failures at 1440, 768 and
    390 pixels.
3.2 Every interactive element SHALL have a visible focus state and a hover or press state.
