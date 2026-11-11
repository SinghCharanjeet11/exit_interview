# Requirements: Landing page and explain app

## Requirement 1: The landing page shows the product working
**User story:** As a judge or developer arriving on the site, I want to see the product
answer a real question within seconds, so that I understand it without reading about it.

1.1 THE first screen SHALL show a 3D stack of real versions of a real open-source file.
1.2 WHEN a visitor picks a line THE SYSTEM SHALL pull out the version that wrote it and
    show the cited explanation recorded from that repository's history.
1.3 WHEN a visitor clicks a layer THE SYSTEM SHALL show that version's commit.
1.4 THE demo data SHALL be produced by `scripts/build-demo-data.ts`, never written by hand.
1.5 WHEN the visitor prefers reduced motion THE 3D scene and scroll effects SHALL stay still.
1.6 Films and illustrations SHALL be generated for this project (Google Flow) and credited.

## Requirement 2: The explain app
**User story:** As a developer, I want to open any public repository, pick a line and get
a cited answer.

2.1 THE app SHALL accept `owner/repo` or a GitHub URL.
2.2 THE app SHALL list files, show the selected file with line numbers, and let the user
    select a line.
2.3 WHEN a line is selected THE SYSTEM SHALL call `/api/explain` and render the answer, the
    evidence trail and the line's history with noise marked.
2.4 THE app SHALL show knowledge at risk and contributors for the repository.
2.5 Errors (bad slug, missing file, rate limit) SHALL say what to do next.
2.6 Contributor email addresses SHALL never be sent to the browser.

## Requirement 3: Quality bar
3.1 Every interactive element SHALL have visible focus, hover and press states.
3.2 The page SHALL work at 390px wide with no horizontal scrolling.
