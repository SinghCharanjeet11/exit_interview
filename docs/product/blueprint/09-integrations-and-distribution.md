# 09 — Integrations and Distribution Strategy

## 1. Integration priority

| Priority | Surface | Why | Product decision |
|---|---|---|---|
| Existing | GitHub Action | Already posts Before-you-merge warnings | Keep stable; validate permissions and fork behaviour |
| Existing | Web app | Main Explain / People / PR workflow | Improve first-use flow and evidence display |
| Existing | CLI | Fast local/dev workflow | Keep focused and scriptable |
| Existing | MCP server | Makes provenance tools available to Kiro/AI clients | Keep read-only and schema-stable |
| Next | Open from GitHub URL | Reduces time to first value | Small, useful distribution feature |
| Later | GitHub App | Native checks, richer permissions/events, installation model | Build after repeated Action usage and feedback |
| Later | VS Code/Kiro extension | Inline explanation while reading code | Reuse core API; do not reimplement tracing |
| Later | GitLab / Bitbucket | Expand repository coverage | Only after GitHub product retention is proven |
| Later | Slack / Jira / Linear | Handover and incident workflows | Add only for a validated user job |
| Research | Sentry integration | Connect runtime incident to historical code | Pilot after evidence mapping is reliable |

## 2. GitHub Action versus GitHub App

### GitHub Action — current practical option

Advantages:
- Fits into existing repository CI workflow.
- Uses repository workflow configuration and can be trialled without a separate marketplace installation.
- Reuses the current implementation.

Limitations to verify:
- Workflow permission scope and fork PR token restrictions.
- Action supply-chain pinning and secret handling.
- API calls and comment updates may need carefully designed idempotency.
- It is not the same native integration experience as a GitHub App Check.

### GitHub App — long-term native option

Useful when Exit Interview needs:
- Installation across selected repositories.
- Webhook-driven PR and push events.
- Native Check Runs and annotations.
- Centralized installation permissions and app-level controls.

GitHub documents that Checks API write operations are available to GitHub Apps, and recommends minimum required permissions. This makes a GitHub App the appropriate future path for rich native Checks, not a quick shortcut for the current deadline.

## 3. Open-from-GitHub URL

Supported inputs should be explicit, such as:

- `https://github.com/{owner}/{repo}/blob/{ref}/{path}#L{line}`
- optionally a supported commit-pinned form.

Rules:
- Accept only HTTPS and the expected GitHub host.
- Parse owner/repo/ref/path/line safely, preserving encoded path characters correctly.
- Do not fetch arbitrary URLs supplied through query parameters.
- Prefer a commit SHA when the input contains one; branch refs are mutable and should be resolved before analysis.
- Show a clear error for unsupported URL shapes.

## 4. MCP design

Keep MCP tools small, predictable and read-only:

- `explain_line`
- `trace_line`
- `check_change`
- `files_at_risk`
- `list_contributors`

For each tool:
- Define strict JSON input schema and bounds.
- Validate repository and ref.
- Return structured content plus provenance links.
- Include resource-limit and partial-result metadata.
- Do not let the MCP model/client bypass user permissions.
- Keep the tool set deterministic and document destructive capability as absent.

MCP is an interoperability surface, not the source of truth. All tools should call the same application use cases.

## 5. Future service offerings

Potential packaging after customer discovery:

- **Individual / Open Source:** public repository analysis, local CLI, basic Explain.
- **Team:** private repository integration, PR checks, shared knowledge reports, configurable retention.
- **Enterprise / Self-hosted:** VPC/on-prem deployment, SSO, audit logs, policy controls, custom retention and local-model/provider controls.

These are hypotheses, not pricing commitments. Validate willingness to pay, security requirements and deployment constraints before building billing or enterprise features.
