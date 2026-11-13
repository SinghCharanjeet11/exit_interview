# Requirements: Landing page and explain app

## Requirement 1: The landing page tells one story and shows the product working
**User story:** As a judge or developer arriving on the site, I want to feel the problem and
see the product solve it within a minute of scrolling, so that I understand it without
reading a feature list.

1.1 THE first screen SHALL state what the product does in one sentence and show a real,
    recorded answer from a public repository next to the story's main character.
1.2 THE page SHALL tell the story of one developer (Sam) who inherits code, gets stuck on
    one line, asks Exit Interview, and understands it, in six scenes.
1.3 EACH scene SHALL pair a generated film or still with real product UI built in HTML
    (never text baked into an image).
1.4 THE demo data SHALL be produced by `scripts/build-demo-data.ts`, never written by hand.
1.5 WHEN the visitor prefers reduced motion, or is on a narrow screen, THE story SHALL show
    still images instead of playing films, and scroll effects SHALL stay still.
1.6 Films and illustrations SHALL be generated for this project (Google Flow) and credited.
1.7 Story films SHALL load only when their scene is near the screen and each SHALL weigh
    under 1.5 MB.
1.8 THE landing page SHALL let the visitor click lines of a real file and read the cited
    answer recorded for them.

## Requirement 2: The explain app
**User story:** As a developer, I want to open any public repository, pick a line and get
a cited answer.

2.1 THE app SHALL accept `owner/repo` or a GitHub URL.
2.2 THE app SHALL show the repository's files as a folder tree, the selected file with line
    numbers and syntax colouring, and let the user select a line by mouse or keyboard.
2.3 WHEN a line is selected THE SYSTEM SHALL call `/api/explain` and render the answer, the
    evidence trail and the line's history with noise marked.
2.4 THE app SHALL show knowledge at risk and contributors for the repository.
2.5 Errors (bad slug, missing file, rate limit) SHALL say what to do next.
2.6 Contributor email addresses SHALL never be sent to the browser.

## Requirement 3: Quality bar
3.1 Every interactive element SHALL have visible focus, hover and press states.
3.2 The site and the app SHALL work at 390px wide with no horizontal page scrolling.
3.3 All colours SHALL come from one set of design tokens (warm graphite and one amber accent).

## Requirement 4: The app feels like a place to work, not a report
**User story:** As a developer using the app, I want it to remember me, show me what it is
doing, and give me something to take away, so that I come back to it.

4.1 WHEN `/app` opens without a repository THE app SHALL show a start screen with a
    repository box, example repositories and the visitor's recent repositories.
4.2 WHILE a repository is opening THE app SHALL show the real stages (checking GitHub,
    cloning, listing files) streamed from the server, and SHALL never show invented numbers.
4.3 WHILE an answer is being prepared THE answer panel SHALL show the steps and a skeleton
    of the answer in place.
4.4 WHEN an answer is shown THE user SHALL be able to copy it as Markdown and copy a link to
    the line.
4.5 WHEN a citation is hovered or focused THE source it points to SHALL be highlighted.
4.6 Files mostly written by people who have left SHALL be marked in the file tree once the
    contributor report has loaded.
4.7 On narrow screens THE app SHALL switch between files, code and answer with tabs.
