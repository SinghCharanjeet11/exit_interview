# Requirements: Open from GitHub

## Introduction
The quickest way to try Exit Interview should be the page you are already on. A developer
reading a file on GitHub should get to the same file and line in Exit Interview in one step.

## Requirement 1: Supported links
1.1 THE SYSTEM SHALL accept `https://github.com/{owner}/{repo}/blob/{ref}/{path}` with an
    optional `#L{n}` or `#L{n}-L{m}`, the same with `www.`, repository links, and pull
    request links.
1.2 THE SYSTEM SHALL accept nothing but `https://github.com` (and `www.github.com`) links,
    SHALL reject user-info, ports, other hosts and non-HTTPS schemes, and SHALL never fetch
    the link itself.
1.3 Encoded characters in paths SHALL be decoded once; paths with `..`, absolute paths or
    control characters SHALL be rejected.

## Requirement 2: Entry points
2.1 `/open?url=<link>` SHALL open the app at the right repository, file and line, or show a
    clear error with a manual fallback.
2.2 `/github.com/{owner}/{repo}/blob/{ref}/{path}#L12` on the Exit Interview site SHALL do
    the same, so that adding the site's address in front of a GitHub link works.
2.3 The start screen and the repository switcher SHALL accept a file link.
2.4 The landing page SHALL offer a bookmarklet that opens the current GitHub page.

## Requirement 3: Revisions
3.1 Branch names can contain `/`, so THE SYSTEM SHALL resolve `{ref}/{path}` on the server
    by trying ref prefixes against the clone.
3.2 WHEN the link points at a revision other than the default branch's head THE SYSTEM
    SHALL open the default branch and SHALL say which revision the link pointed at. It SHALL
    never silently pretend to show another revision.
3.3 WHEN the file does not exist on the default branch THE SYSTEM SHALL say so and open the
    repository.
