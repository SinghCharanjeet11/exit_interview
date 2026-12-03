# Follow-up questions: research and decision

3 Dec 2026. Question: should Exit Interview add an AI agent people can talk to when an
explanation still leaves them unsure?

**Decision:** yes, as a short, evidence-bound follow-up about the same lines ("Ask about this
answer"), not as an open-ended agent. Spec: `.kiro/specs/follow-up/`.

## What we found

**In the product.** The app already had a one-shot "Ask something specific about this line" box.
It appeared only with a model configured, forgot the previous answer, and could not read beyond
the first set of sources. The blueprint says not to position the product as "another code
chatbot" and limits AI to a "constrained interpreter of retrieved evidence" with no tools.

**Multi-turn accuracy.** Leading models scored 39% worse on average when a task was spread over
several turns; they commit to early assumptions and don't recover, even in two-turn
conversations. Retrieval doesn't remove the effect.
- [LLMs Get Lost In Multi-Turn Conversation (Laban et al.)](https://arxiv.org/abs/2505.06120), [ICLR 2026 oral](https://iclr.cc/virtual/2026/oral/10009147)
- [Diagnosing multi-turn degradation in RAG](https://arxiv.org/pdf/2609.36700)

**Developer trust.** 46% of developers distrust AI accuracy (31% in 2024); the top frustration
(66%) is answers that are "almost right"; 75% still ask a person when they don't trust the AI.
- [Stack Overflow 2025 Developer Survey](https://stackoverflow.blog/2025/12/29/developers-remain-willing-but-reluctant-to-use-ai-the-2025-developer-survey-results-are-here/)

**Follow-up questions help understanding,** mostly in preference and usability; evidence of
better objective understanding is thinner, and dialogue takes longer.
- [TalkToModel (Nature Machine Intelligence)](https://www.nature.com/articles/s42256-023-00692-8)
- [May I ask a follow-up question?](https://arxiv.org/html/2309.13965v1)
- [Measuring user understanding in dialogue-based XAI](https://arxiv.org/html/2408.06960v1)

**General chat is crowded.** GitHub Copilot Chat answers questions about pull requests,
commits and reviews; Unblocked raised $20M for cited answers across Slack, GitHub and Jira.
- [GitHub Copilot: explore a codebase](https://docs.github.com/en/copilot/tutorials/explore-a-codebase)
- [TechCrunch on Unblocked](https://www.techcrunch.com/2025/05/06/unblocked-raises-20-million-for-its-ai-assistant-to-help-devs-understand-legacy-codebases)

**Agents that read repository text get hijacked.** Public GitHub issues have tricked coding
agents and AI workflows into planting backdoors or leaking private code.
- [Trail of Bits on Copilot](https://blog.trailofbits.com/2025/08/06/prompt-injection-engineering-for-attackers-exploiting-github-copilot/)
- [CSO Online on GitLost](https://www.csoonline.com/article/4194448/github-ai-agent-leaks-private-repositories-via-prompt-injection.html)
- [NVIDIA on agentic developer tools](https://developer.nvidia.com/blog/from-assistant-to-adversary-exploiting-agentic-ai-developer-tools)

## Before and after

| | Before | After: Ask about this answer | Not chosen: open-ended agent |
|---|---|---|---|
| When confused, the user can | Ask one question, then start over | Hold a short conversation (up to 5 follow-ups) about the same lines | Ask anything |
| Works without a model | No | Yes: suggested follow-ups answer from history | No |
| Reads more evidence | No | Yes, only from these lines' history | Anything, with tools |
| Every sentence cites a source | Yes | Yes, same verifier on every reply | Hard to enforce |
| Accuracy over a conversation | n/a | Each reply rebuilt from evidence, not chat memory | ~39% worse multi-turn |
| Prompt-injection exposure | Low | Low: no tools, verifier on every reply | High |
| Fits the blueprint | Yes | Yes | No |
| Model calls per confused user | 1 | 0–5, capped and rate-limited | Open-ended |
