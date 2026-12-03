# Before you merge as a GitHub Action

The workflow in [`.github/workflows/before-you-merge.yml`](../.github/workflows/before-you-merge.yml) runs `scripts/check-pr.ts` on every pull request. It traces each line the pull request removes or rewrites, and reports the ones that history says were written on purpose: the commit that wrote them links an issue or pull request, or explains itself.

Warnings are advice. The job passes unless you turn on `EXIT_INTERVIEW_FAIL_ON`.

## What it writes

| Where | When |
|---|---|
| Job summary | Always, including when there are no warnings and when history is cut short |
| One pull request comment | When there are warnings and the token may comment. Later runs edit that comment instead of adding new ones; it never touches other comments |
| Warning annotation | For each high-priority warning |

Each warning shows its priority, its evidence label (strong, partial, weak or unavailable), why it fired, what to check before merging and what history can't tell you. The rules are fixed and versioned (`RISK_POLICY`), and no language model is involved, so the same pull request always gets the same report.

"No historical warning found" does not mean a change is safe. It means no removed line has a documented reason in history.

## Permissions

```yaml
permissions:
  contents: read        # read the repository and its history
  pull-requests: write  # post or edit the one Exit Interview comment
```

Nothing else is requested. The token is the workflow's own `GITHUB_TOKEN`; no other secret is used.

## Pull requests from forks

The workflow runs on `pull_request`, never `pull_request_target`. For a pull request from a fork, GitHub gives the job a read-only token and no secrets, so code from the fork can't write to your repository. The script notices the fork (head repository differs from base), skips the comment, and writes the report to the job summary with a note saying why.

Never switch this workflow to `pull_request_target`: it would run the fork's code with a write token.

## Other hardening

- Actions are pinned to full commit SHAs, with the version in a comment.
- `actions/checkout` runs with `persist-credentials: false`, so the token isn't left in `.git/config`.
- `npm ci --ignore-scripts`: dependency install scripts don't run.
- One run per pull request at a time (`concurrency`), and a 15-minute timeout.
- If commenting fails for any reason (permissions, rate limit, network), the job logs a warning and keeps the summary. It never fails because of a comment.
- Removed lines are passed through secret redaction before they appear anywhere.

## Settings

| Environment variable | Default | Effect |
|---|---|---|
| `EXIT_INTERVIEW_FAIL_ON` | not set | Set to `high` to fail the job when there is a high-priority warning |
| `OPT_OUT_LIST` | not set | Comma-separated contributor names or emails to leave out, in addition to `.exitinterview-ignore` |

## Shallow history

Tracing needs the full history, so the workflow checks out with `fetch-depth: 0`. If history is shallow anyway, the job adds a `::warning::` annotation, and the report says that history was cut short instead of looking clean.
