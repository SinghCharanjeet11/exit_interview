# 13 — Research and Resource Library

**Research checked:** 3 December 2026. Prefer official documentation for implementation details. Product pages are included to understand overlap and differentiation, not as proof of product quality.

## A. Git fundamentals

1. [Git `git-log` documentation](https://git-scm.com/docs/git-log.html) — authoritative reference for `-L` line-range/function history tracing. Important limitations: the range must exist at the starting revision and traversal is constrained. This informs base-SHA handling.
2. [Git `git-blame` documentation](https://git-scm.com/docs/git-blame) — line attribution, porcelain output, range limiting and copy detection options. Use as a supporting trace, not as proof of intent.
3. [Git `git-diff` documentation](https://git-scm.com/docs/git-diff) — diff formats and rename/copy options; use machine-readable output for old/new line mapping.
4. [Git `git-range-diff` documentation](https://git-scm.com/docs/git-range-diff) — useful for understanding rewritten/rebased patch series when comparing iterations.

## B. GitHub integration

5. [GitHub REST API — Pull request reviews](https://docs.github.com/en/rest/pulls/reviews) — retrieve review objects and discussions where permissions permit.
6. [GitHub REST API — Check runs](https://docs.github.com/en/rest/checks/runs) — native per-commit checks; write operations require a GitHub App.
7. [Using the REST API to interact with checks](https://docs.github.com/en/rest/guides/using-the-rest-api-to-interact-with-checks) — explains check suites/runs, annotations and the GitHub App constraint.
8. [Choosing permissions for a GitHub App](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/choosing-permissions-for-a-github-app) — select minimum permissions. Essential before building an installable app.
9. [Using webhooks with GitHub Apps](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/using-webhooks-with-github-apps) — event subscription and webhook-secret guidance.
10. [GitHub App best practices](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/best-practices-for-creating-a-github-app) — minimum permissions, token scope and webhook use instead of polling.
11. [Secure use of GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use) — secure workflow dependencies, token handling and action pinning guidance.

## C. Kiro workflow resources

12. [Kiro — Your first project](https://kiro.dev/docs/getting-started/first-project/) — overview of steering, specs, hooks and MCP.
13. [Kiro Steering](https://kiro.dev/docs/steering/) — persistent project context and steering modes.
14. [Kiro Hooks](https://kiro.dev/docs/hooks/) — event-triggered automation; use for deterministic validation such as tests and citation checks.
15. [Kiro Agent Skills](https://kiro.dev/docs/skills/) — reusable workflow guidance; keep skill instructions focused and use scripts for deterministic tasks.
16. [Kiro Powers](https://kiro.dev/docs/powers/) — bundles MCP tools, skills and knowledge. Keep existing powers aligned with the actual engine behaviour.
17. [Kiro MCP documentation](https://kiro.dev/docs/mcp/) — project MCP configuration and integration reference.

## D. MCP

18. [Model Context Protocol specification](https://modelcontextprotocol.io/specification/2025-11-25) — protocol reference. Pin the version your server/client actually supports; do not assume the newest draft feature is available in the deployed client.
19. [MCP security best practices](https://modelcontextprotocol.io/docs/2025-11-25/tutorials/security/security_best_practices) — security considerations for MCP hosts/servers and tool access. Re-check against the SDK/version used by the project.

## E. AI and security

20. [OWASP Top 10 for Large Language Model Applications](https://owasp.org/www-project-top-10-for-large-language-model-applications/) — prompt injection, insecure output handling, sensitive information disclosure, excessive agency and overreliance are directly relevant to repository evidence and MCP tools.
21. [OWASP Top 10 Web Application Security Risks](https://owasp.org/www-project-top-ten/) — general application security checklist.
22. [GitHub secret scanning](https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning) — useful reference for preventing accidental secret exposure in source and logs.

## F. Adjacent products — learn from their positioning

23. [GitLens core features](https://help.gitkraken.com/gitlens/gitlens-features/) — authorship, blame, CodeLens and visual history. Baseline capability overlap: simple “who changed this?” is not enough differentiation.
24. [Sourcegraph Code Search](https://sourcegraph.com/docs/code-search) — searches code and commit history; demonstrates the value of finding symbol usage, code ownership and historical diffs.
25. [Sourcegraph Cody](https://sourcegraph.com/docs/cody) — AI codebase context and coding assistance. Exit Interview should not compete as a generic code assistant.
26. [GitHub Copilot code review](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/copilot-code-review) — general AI pull-request review. Exit Interview's distinctive angle is historical rationale and provenance behind removed code.
27. [CodeScene](https://codescene.com/) — code health, hotspots and knowledge distribution concepts. Review current product documentation and feature availability before making precise comparison claims.

## G. Kiroween references and lessons

28. [Kiroween 2025 official Devpost gallery](https://kiroween-2025.devpost.com/project-gallery) — past entries marked as winners; useful for studying presentation, workflows and Kiro usage.
29. [UnitSet — Devpost](https://devpost.com/software/unitset) — overall 2nd place in 2025; documents a large multi-component workflow and extensive use of Kiro specs, steering, hooks and MCP. Lesson: explain how the pieces work together, not merely count them.
30. [InteractionKit — Devpost](https://devpost.com/software/kiro-interactionkit) — overall 1st place in 2025; demonstrates reusable templates, practical workflow and well-explained Kiro hooks/MCP/spec usage.
31. [Faxi — Devpost](https://devpost.com/software/faxi-16iecy) — Best Resurrection in 2025; illustrates a clear user problem and complete end-to-end workflow.
32. [RumorNet — Devpost](https://devpost.com/software/rumornet) — Best Frankenstein in 2025; illustrates an explicit multi-technology architecture and a clear explanation of why the combination matters.
33. [Kiroween 2026 official rules](https://kiroween.devpost.com/rules) — use this for current eligibility, categories, dates, prize and submission conditions; do not rely on 2025 rules for 2026 requirements.

## H. Competitive positioning matrix

| Product/tool | Strong at | Exit Interview should differentiate by |
|---|---|---|
| GitLens | Line blame, authorship, visual file history | Tie a deleted range to PR/issue rationale and actionable change review |
| Sourcegraph | Search across code and history, code navigation | Focus on why a specific line/range was introduced and what evidence accompanies its removal |
| Copilot code review | General code review suggestions | Historical provenance of removed behaviour and claim-level evidence |
| CodeScene | Hotspots, code health, knowledge distribution | Explain concrete rationale and turn risk/knowledge signals into review/handover actions |

Avoid claiming competitors cannot do a capability without a current feature-by-feature audit. Position by your product's focus, not by disparaging competitors.

## I. How to use these resources

- Use Git docs to validate trace semantics and edge cases.
- Use GitHub docs to choose permissions and integration surface.
- Use Kiro docs to keep development process evidence accurate.
- Use MCP docs to secure tools and pin protocol compatibility.
- Use OWASP to test untrusted repository input and AI boundaries.
- Use competitor docs to avoid building a weaker duplicate of blame, search or generic PR review.
- Use past Kiroween submissions to improve clarity, end-to-end demos and proof of Kiro usage.
