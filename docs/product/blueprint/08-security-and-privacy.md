# 08 — Security, Privacy and Trust Boundaries

## 1. Threat model summary

Exit Interview processes source code, commit history, PR discussions and potentially private repository data. Treat all of it as sensitive and partially untrusted.

Primary threats:
- Malicious repository URL or path leading to SSRF/path traversal.
- Git command injection or resource exhaustion.
- Prompt injection embedded in code/comments/issues/PR descriptions.
- Private source leakage through logs, model providers, cache collisions or public links.
- Forged GitHub webhook events.
- Excessive GitHub token permissions.
- Cross-tenant cache/data leakage.
- Malicious model output rendered as HTML or interpreted as code.

## 2. Trust boundaries

1. User/browser input → API.
2. API → repository fetch/clone process.
3. Repository content → evidence extraction.
4. GitHub API → normalized evidence store.
5. Evidence store → external model provider (optional).
6. Model output → verifier and UI renderer.
7. GitHub webhook → integration worker.

Each boundary needs validation, authorization and bounded resource use.

## 3. Required controls

### Repository and Git execution

- Allowlist supported hosts; parse owner/repository from a strict format.
- Block loopback, private-network, link-local and metadata-service targets if any URL fetch path exists.
- Resolve DNS safely and defend against DNS rebinding where applicable.
- Never interpolate user-controlled values into a shell command.
- Prefer subprocess argument arrays with fixed executables and explicit working directories.
- Disable hooks and unsafe Git config in untrusted clones where feasible.
- Run in a restricted temporary directory/container with CPU, memory, file-size and time limits.
- Reject path traversal, absolute paths outside repository root, symlink escapes and oversized repositories.
- Do not execute build scripts, tests or repository-provided programs as part of analysis.

### GitHub authentication

- Use least-privilege permissions.
- For the current Action, explicitly document the `GITHUB_TOKEN` permissions it needs and avoid write scope unless necessary.
- A future GitHub App should request only the minimum repository permissions for its chosen events and APIs.
- Verify webhook signatures with the configured secret and use delivery IDs/idempotency to prevent replay or duplicate processing.
- Store installation/user tokens as secrets, rotate them and never include them in logs or model prompts.

### Model and prompt security

- Treat all repository-originated text as untrusted evidence, not instructions.
- Keep model away from credentials and arbitrary execution tools.
- Redact secrets before external provider calls.
- Validate structured output and escape it before rendering.
- Cap input/output tokens and calls per repository/user.
- Provide a no-external-model mode.

### Cache and storage

- Key cache entries by canonical repository identity, immutable revision and permission/tenant scope.
- Never let public-cache entries expose private repository payloads.
- Use encryption at rest for persisted sensitive data where supported by deployment storage.
- Define TTLs for raw clone data, normalized evidence and generated answers separately.
- Provide deletion/opt-out behaviour and document what remains in GitHub itself.

### Application controls

- Rate-limit by user/client and global resource budget.
- Set request/body size limits.
- Use CSP and secure headers.
- Validate every external URL before rendering/opening it.
- Apply CSRF protection to state-changing web endpoints.
- Do not allow model text to choose arbitrary redirect destinations.
- Keep dependency scanning, lockfile review and secret scanning in CI.

## 4. Recommended first-release data policy

- Repository source is processed only for the requested repository and revision.
- No repository code is used to train a model by Exit Interview.
- External model processing is opt-in/configurable and clearly disclosed; actual provider retention/training depends on selected provider and account terms.
- Temporary clones are deleted after analysis unless a documented cache requires a limited subset.
- Store minimal evidence metadata and source links rather than duplicating complete source files.
- Provide a “model disabled / evidence-only” option.

Do not publish absolute privacy guarantees until implementation and provider contracts are verified.

## 5. Security verification cases

- Malformed GitHub URL, encoded traversal and URL user-info tricks.
- Redirect to loopback/private IP/metadata host.
- Oversized repository, large packfile and deep history exhaustion.
- Symlink pointing outside checkout.
- PR body containing prompt-injection instructions.
- Commit message containing secrets or HTML/JavaScript.
- Invalid/forged webhook signature and repeated delivery.
- Same repo cached under two tenants with different permissions.
- Model returns unknown evidence IDs, HTML or huge output.
- Rate-limit exhaustion and concurrent duplicate scans.

## 6. Release gate

Do not ship a new repository-ingestion or GitHub integration feature until the threat cases relevant to that feature have tests and the security review is documented. The uploaded overview reports prior SSRF/path-traversal hardening and rate limits; re-verify these against the current implementation before adding new code paths.
