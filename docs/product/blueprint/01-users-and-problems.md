# 01 — Users, Problems and Validation

## 1. User segments

### Primary: reviewer / senior engineer

**Context:** Reviews a pull request touching unfamiliar, old or critical code.  
**Job:** Decide whether a change removes a behavioural constraint or historical fix worth investigating.  
**Current workarounds:** Git blame, commit search, PR archaeology, asking the original author, reading tests and searching chat/issues.  
**Pain hypothesis:** The relevant reason is scattered across multiple tools and takes too long to reconstruct.

### Secondary: new team member

**Context:** Enters a mature repository and needs to understand a module.  
**Job:** Understand the purpose and history of a specific code path without relying on tribal knowledge.  
**Pain hypothesis:** The code may be documented syntactically but not historically.

### Secondary: engineering manager / tech lead

**Context:** Key contributors leave, teams reorganize, or ownership is concentrated.  
**Job:** Identify where knowledge is concentrated and create useful handover actions.  
**Pain hypothesis:** Bus-factor charts alone do not tell the manager what knowledge to transfer first.

### Secondary: open-source maintainer

**Context:** Reviews contributions to a project with long history and volunteer maintainers.  
**Job:** Avoid losing rationale behind compatibility and regression fixes.  
**Pain hypothesis:** The context may exist, but discovery is expensive.

## 2. Jobs-to-be-done

| Job | Trigger | Desired result | Product surface |
|---|---|---|---|
| Explain a line | Developer selects code | History + original rationale + source links | Explain |
| Understand a block | Developer investigates a function | Consolidated history across a range | Explain (future range support) |
| Check a deletion | PR removes/rewrites code | Few actionable historical warnings | Before you merge |
| Prepare a handover | Contributor leaves or changes role | Evidence-backed knowledge brief | People / Handover |
| Locate expertise | Critical file needs a reviewer | Candidate contributors with evidence and caveats | People |

## 3. Problem statements to validate

These are hypotheses, not proven customer facts:

1. Developers spend significant time reconstructing why old code exists.
2. Important intent is often present in commits and PR discussions but is hard to find from the current code line.
3. Reviewers miss historical context when large diffs contain deletions or rewrites.
4. Ownership concentration and contributor departure create real onboarding or maintenance cost.
5. Teams will adopt a repository read-only tool if it is fast, trustworthy and permission-transparent.

## 4. Interview plan

Speak to 5–8 engineers/maintainers before expanding the feature set. Ask about their last real incident, not whether they “like AI”.

Questions:

1. Tell me about the last time you removed or changed code and later discovered it had a hidden reason.
2. How did you find the original reason? Which tools did you use and how long did it take?
3. Was the reason in a commit, PR, issue, test, document or someone's memory?
4. Have you ever reverted a change because an old behaviour was lost?
5. What makes you trust or ignore automated PR comments?
6. What evidence would make a warning actionable rather than annoying?
7. How do you hand over a module when its primary maintainer leaves?
8. What repository data would your company refuse to send to an external service or model?
9. Would you prefer GitHub Action, GitHub App, IDE, CLI or web? Why?
10. What would make you uninstall a tool like this?

Avoid leading questions such as “Would an AI tool that saves time be useful?”

## 5. Lightweight validation experiment

Run a concierge test on 3–5 repositories with permission:

- Choose 10 historical bug-fix or security-related changes per repository where the linked issue/PR gives clear intent.
- Create PRs that remove or alter the relevant lines, including both true-risk and harmless-change examples.
- Compare Exit Interview findings with maintainer judgments.
- Ask maintainers to rate each finding: useful, noisy, incorrect, or missing context.
- Record whether the source links let them verify the warning quickly.

Do not use public repositories as evidence of private-company willingness to pay. They validate mechanics, not purchasing behaviour.

## 6. Evidence of product-market signal

Early positive signs:

- A reviewer says the tool found context they would not have found quickly.
- The team keeps the integration enabled after a trial.
- Warnings are discussed in review rather than automatically ignored.
- A maintainer uses a handover report to onboard another developer.
- Teams request support for additional repositories or workflows.

Weak signals:

- People say the idea is cool.
- Users open a dashboard once.
- Many warnings are generated but few are useful.
- AI answers are long but not checked.
