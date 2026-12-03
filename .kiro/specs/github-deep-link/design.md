# Design: Open from GitHub

- `packages/core/src/links.ts`: `parseGitHubUrl(input)` → `{ kind: "repo" | "file" | "pull", owner, repo, rest?, line?, endLine?, number? }` or null.
  `rest` is `{ref}/{path}` undivided. Pure and property-tested: anything it accepts has a
  valid slug, and hostile inputs are rejected.
- `apps/web/app/open/page.tsx`: a client page that reads `url` from the query (and the hash
  of the current address), parses it and replaces the location with `/app?...&blob=<rest>&line=n`.
- `apps/web/app/github.com/[...path]/page.tsx`: the same, built from the path and
  `location.hash` (the hash never reaches the server, so this must run in the browser).
- `/api/resolve?repo=&blob=` → `{ file, ref, atHead }`: tries `ref` prefixes
  (`git rev-parse --verify --quiet <candidate>^{commit}` and `origin/<candidate>`) against
  the clone, then checks that the file exists at HEAD.
- `ExplainApp`: when the URL has `blob`, it resolves it after the repository opens, then
  opens the file at the line and shows a notice when `atHead` is false.
