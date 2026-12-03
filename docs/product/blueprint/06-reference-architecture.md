# 06 — Reference Architecture

## 1. Architecture rule

**One domain engine; multiple adapters.** The web app, CLI, MCP server and GitHub Action must call the same core use cases. Do not duplicate Git tracing or risk rules in each surface.

## 2. Logical components

```mermaid
flowchart TD
    U[Developer / Reviewer / Maintainer]
    subgraph Surfaces
      WEB[Next.js Web App]
      CLI[CLI]
      MCP[MCP Server]
      GHA[GitHub Action]
      APP[Future GitHub App]
    end
    API[Application API / Use Cases]
    ORCH[Workflow Orchestrator]
    DIFF[Diff & Revision Resolver]
    GIT[Git History Adapter]
    GH[GitHub Evidence Adapter]
    EVID[Evidence Normalizer & Provenance Store]
    RULES[Deterministic Signal / Priority Engine]
    LLM[Optional LLM Adapter]
    VERIFY[Citation & Output Verifier]
    CACHE[Scoped Cache]
    OBS[Telemetry / Audit Events]

    U --> WEB
    U --> CLI
    U --> MCP
    U --> GHA
    U --> APP
    WEB --> API
    CLI --> API
    MCP --> API
    GHA --> API
    APP --> API
    API --> ORCH
    ORCH --> DIFF
    ORCH --> GIT
    ORCH --> GH
    DIFF --> GIT
    GIT --> EVID
    GH --> EVID
    EVID --> RULES
    EVID --> LLM
    RULES --> VERIFY
    LLM --> VERIFY
    VERIFY --> API
    ORCH <--> CACHE
    API --> OBS
    ORCH --> OBS
```

## 3. Suggested boundaries

### Domain/core package

Pure or mostly deterministic operations:
- Repository identity and revision validation.
- Diff parsing and deleted-range extraction.
- Line/range trace orchestration.
- Evidence normalization.
- Signal extraction and priority policy.
- Claim/evidence verification.
- Finding and handover schemas.

### Adapters

- Git adapter: safe, bounded local Git operations.
- GitHub adapter: PR/issue/review/commit retrieval and permission handling.
- Model adapter: optional OpenAI-compatible provider interface.
- Storage adapter: scoped cache and minimal persisted records.
- Surface adapters: HTTP, CLI, MCP and GitHub Action.

### UI

- Explain workspace.
- Before-you-merge summary and detail.
- Knowledge-at-risk / People.
- Handover preview.
- Settings and data/retention information.

## 4. Canonical use cases

- `explainLine(repository, revision, path, line)`
- `explainRange(repository, revision, path, startLine, endLine)`
- `checkChange(repository, baseSha, headSha, diffOptions)`
- `getKnowledgeRisk(repository, revision, scope, window)`
- `generateHandover(repository, revision, contributorOrArea, window)`

The same request/response contracts should back all interfaces. MCP tools are adapters around these use cases, not a second business-logic layer.

## 5. Repository data lifecycle

1. Validate repository identifier and permission context.
2. Acquire repository data in an isolated workspace with clone-size and time limits.
3. Resolve immutable SHAs.
4. Perform bounded Git operations without shell interpolation.
5. Retrieve permitted GitHub artifacts.
6. Normalize/redact evidence.
7. Cache only by repository + revision + scope.
8. Delete temporary clone/workspace according to retention policy.

## 6. Suggested internal package ownership

Map these boundaries to actual existing packages before refactoring. The uploaded overview identifies `packages/core` and `apps/web`; it does not provide a full repository tree, so names below are conceptual rather than asserted paths.

| Boundary | Likely ownership |
|---|---|
| Domain use cases and schemas | `packages/core` |
| Web interface | `apps/web` |
| CLI adapter | existing CLI package or app |
| MCP adapter | existing MCP server package |
| GitHub Action | existing action package/workflow |
| Shared GitHub client | core adapter or dedicated package after inspection |
| Provider/model adapter | existing model answer module |

## 7. Reliability principles

- Use immutable SHAs for analysis and cache identity.
- Make retries idempotent.
- Use bounded concurrency and queueing for expensive scans.
- Return partial results with explicit coverage when some paths cannot be traced.
- Do not treat a partial scan as a clean scan.
- Log identifiers, timings, outcomes and counts; avoid logging source code or secrets.
- Make each surface report the same priority and evidence-quality policy version.
