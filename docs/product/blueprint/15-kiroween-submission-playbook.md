# 15 — Kiroween Submission Playbook

## 1. Frankenstein-category story

Exit Interview's Frankenstein story is not “we used many technologies”. It is that several kinds of engineering knowledge are stitched together into one workflow:

- Git's line/range history reconstructs code provenance.
- GitHub PRs, reviews and issues add human intent.
- Evidence verification constrains AI explanations.
- GitHub Action moves the analysis into code review.
- MCP exposes the same core intelligence to AI development tools.
- CLI and web surfaces make the capability usable by developers and reviewers.

The combination matters because code history by itself identifies who/when; discussion artifacts often explain why; the risk workflow brings that context to the point where a change is being made.

## 2. 30-second judge explanation

> Developers inherit code whose original authors and rationale may no longer be available. Git blame tells us who changed a line, but not necessarily why it was introduced. Exit Interview connects line history with pull requests, reviews and issues, then checks removed code before merge. It gives reviewers source-linked historical context and helps teams preserve knowledge when contributors move on.

## 3. Three-minute demo path

1. **Problem (0:00–0:25):** show a developer facing an unfamiliar line; make the cost of missing historical context clear.
2. **Explain (0:25–0:55):** select a real line and show origin commit plus linked evidence.
3. **Protect (0:55–1:35):** remove a historically important line and show the Before-you-merge finding, evidence and suggested verification.
4. **Preserve (1:35–2:00):** show knowledge concentration and a cited handover note.
5. **Frankenstein architecture (2:00–2:30):** briefly show Git, GitHub evidence, citation verifier, MCP and GitHub Action working together.
6. **Kiro implementation (2:30–2:50):** show real specs/steering/hooks/MCP usage from the repository, not slides claiming features that were not used.
7. **Close (2:50–3:00):** “The history behind your code, before it becomes a production surprise.”

Use a single coherent example throughout if possible. Avoid showing many disconnected screens.

## 4. What to learn from 2025 winners

- **UnitSet (Overall 2nd):** the submission explains a complex multi-part system as one coherent workflow and describes substantial Kiro use. Lesson: architecture integration and Kiro proof matter more than a raw feature count.
- **InteractionKit (Overall 1st):** it offers a practical reusable foundation and shows how hooks/specs/steering/MCP improve developer workflow. Lesson: make the user benefit and Kiro's role tangible.
- **Faxi (Best Resurrection):** a specific audience and complete end-to-end problem/solution story. Lesson: a judge should understand the problem without needing to understand the stack.
- **RumorNet (Best Frankenstein):** explicitly explains the architectural combination and trade-offs. Lesson: explain why the pieces had to be combined.

These are reference examples, not a promise of judging outcomes. See `13-research-resources.md` for the source pages.

## 5. Kiro proof checklist

Capture real proof of:
- Specs that shaped core features.
- Steering files that constrained architecture or citation behaviour.
- Hooks that actually ran during development (especially the change/fence check).
- MCP server tools and a real call.
- Skills/powers that perform documented workflows.
- Tests or fixes resulting from Kiro-guided implementation.

For each item: show the file/configuration, the Kiro interaction and the resulting behaviour. Do not fabricate screenshots or imply a capability was used if it was not.

## 6. Judge questions to prepare

**How is this different from Git blame?**  
Git blame/line history gives attribution and evolution. Exit Interview connects that history to PR/review/issue evidence, then uses it in a deletion-focused review workflow with source-linked findings.

**How do you prevent AI hallucinations?**  
The model receives retrieved evidence, must reference known evidence IDs, and its output is validated. No-key mode provides quote-only evidence. Unsupported claims are removed or labeled unknown.

**Can you guarantee a flagged deletion will cause a bug?**  
No. We identify evidence-backed historical constraints that deserve review. Runtime outcomes depend on current system behaviour and tests.

**What if history is missing?**  
We report unavailable/partial history and reduce the finding's evidence quality. We never invent rationale.

**Why use MCP?**  
It lets compatible AI tools access the same provenance functions while keeping business logic in the core engine.

**What if a repo is private?**  
Access is scoped to authorized credentials. The product must use least privilege, explain what data is processed and offer evidence-only/local deployment options where required.

**Why not just use Copilot code review?**  
General review and historical provenance are related but different. Exit Interview focuses on reconstructing why removed code was introduced and showing the supporting historical sources.

## 7. Current submission caveat

The uploaded overview lists deployment, Kiro proof captures, final voiceover, public video, Devpost write-up and repository-publication work as remaining tasks at the time it was written. Re-check each item against the live submission portal and current 2026 rules. The 2026 official rules, not the 2025 page, are authoritative for eligibility, timing and submission requirements.
