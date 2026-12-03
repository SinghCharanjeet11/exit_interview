# 04 — Before You Merge: Change-Risk Engine Specification

## 1. Objective

Identify **specific removed or materially rewritten code** whose history contains evidence that should prompt review. The goal is not to predict every regression. The goal is to recover important historical context at the moment a change is reviewed.

## 2. Correct mental model

Use two independent dimensions:

1. **Change priority:** How strongly the available signals justify a human review (High / Medium / Low / No finding).
2. **Evidence quality:** How well the system can support the explanation (Strong / Partial / Weak / Unavailable).

Example: a potentially severe security-related change may have High priority but only Partial evidence because a linked PR is inaccessible. Never collapse these into one confidence number.

## 3. Processing pipeline

### Step 1 — Establish the comparison range

- Resolve the PR base SHA and head SHA, not mutable branch names alone.
- Determine the merge base if the workflow uses arbitrary compare refs.
- Record whether the checkout is shallow and whether the required history is present.
- Do not silently substitute the default branch when a requested base is unavailable.

### Step 2 — Parse the diff

- Use a machine-readable diff with explicit old/new paths and zero-context line ranges.
- For every deleted hunk, preserve the **old path and old-line range at the base revision**.
- Detect renames and copies where possible, but keep the old path as the origin for removed lines.
- Group adjacent deletions into a hunk; later group findings by shared origin commit or linked issue to reduce noise.
- Exclude binary files, generated/vendor files and submodules by configurable policy, and report exclusions in scan coverage.

### Step 3 — Trace deleted code against the base revision

- Trace the old range at the base SHA, not at the head where the lines no longer exist.
- Use the existing `git log -L` capability for range evolution, with bounded history depth and execution time.
- Use blame/copy detection or rename-aware history as a secondary aid when line movement or copy-paste makes the direct trace incomplete.
- Keep line-level provenance separate from a broader function-level contextual trace.
- If Git history is shallow or the line cannot be traced, return “history unavailable” rather than guessing.

Git documents `git log -L` as tracing the evolution of a line range/function within a file; the range must exist at the starting revision and the traversal has constraints. This is why base-revision handling and fallback states matter. See the official Git links in `13-research-resources.md`.

### Step 4 — Retrieve linked artifacts

For origin commits and relevant nearby commits:

- Find associated PRs where available.
- Retrieve PR body, review summaries/comments and linked issues only within authorized scopes.
- Look for explicit references in commit messages and PR metadata.
- Retrieve test changes from the same historical change when feasible.
- Do not treat mere temporal proximity as a proven link.

### Step 5 — Extract deterministic signals

Store signals as structured items with evidence IDs. Suggested initial signals:

| Signal | Evidence required | Notes |
|---|---|---|
| Explicit bug-fix rationale | Commit/PR/issue explicitly describes a bug or regression | A message classifier can assist, but link/source text must be shown |
| Security or access-control rationale | Linked issue/PR/review explicitly describes a security boundary | Do not classify a generic “auth” word as a confirmed security fix |
| Regression test added with change | Test assertion changed/added in same linked change | Show test path/name and what it asserts |
| Revert/cherry-pick lineage | Git history shows revert or cherry-pick relation | Can indicate sensitive history; inspect context |
| Reviewer warned against removal | Review comment explicitly describes why behaviour matters | Show the exact discussion link/excerpt |
| Compatibility constraint | Linked discussion/test/issue specifies supported behaviour | Do not infer from old age alone |
| Concentrated ownership | Defined contribution analysis shows limited contributors | Context signal only; never a stand-alone high-risk trigger |

### Step 6 — Assign initial priority tier

Use transparent rules, not an LLM-generated score:

- **High:** at least one direct, relevant signal tied to the removed behaviour, such as a linked security/regression fix or reviewer warning, and evidence quality is at least Partial.
- **Medium:** a relevant bug/compatibility/test signal exists but the linkage or current applicability is incomplete; show why it needs review.
- **Low / informational:** history is interesting but does not establish a concrete behavioural constraint. Usually display in Explain, not as a PR warning.
- **No finding:** no relevant evidence signal. Say “No relevant historical evidence found”; do not say “safe to merge”.

Tune these rules with maintainer-reviewed examples. Do not add a 0–100 risk score until you have labeled outcomes and calibration evidence.

### Step 7 — Generate the finding

LLM may summarize structured signals and suggest verification steps. It must not create evidence records, change tiers, invent source links or call a deletion safe. A deterministic postprocessor validates all IDs, paths, ranges, text limits and priority rules.

### Step 8 — Publish and observe

- Group related findings; avoid one comment per line.
- Use a single PR summary comment initially (existing behaviour) with links to detail.
- Report scan coverage, files skipped and history limitations.
- Allow feedback: useful / noisy / incorrect / missing context.
- Keep the default advisory; repository administrators may later configure thresholds.

## 4. Finding contract

```ts
 type ChangeFinding = {
   id: string;
   repository: string;
   baseSha: string;
   headSha: string;
   oldPath: string;
   oldStartLine: number;
   oldEndLine: number;
   summary: string;
   historicalRationale: string;
   priority: "high" | "medium" | "low";
   evidenceQuality: "strong" | "partial" | "weak" | "unavailable";
   triggerSignals: Array<{ type: string; evidenceIds: string[]; explanation: string }>;
   unknowns: string[];
   suggestedActions: string[];
   evidenceIds: string[];
 };
```

## 5. Edge cases that must be tested

- Rename without content change.
- Code moved to another file.
- Code copied from another file.
- Entire file deleted.
- File deleted and recreated under same name.
- Large function rewrite where line numbers shift.
- Formatting-only change and whitespace noise.
- Merge commit and cherry-pick.
- Shallow clone / missing parent history.
- Binary, generated, vendor and submodule files.
- Multiple base branches or stale PR base.
- Fork PR with restricted token permissions.
- LFS pointer or sparse checkout.
- Very large diff and resource-budget exhaustion.
- Same historical source supports multiple removed hunks.

## 6. Performance and cost controls

- Deduplicate identical origin ranges/commits across a PR.
- Bound number of hunks, history depth, Git subprocess runtime, GitHub API calls and model tokens.
- Prioritize hunks with direct deletion and available provenance; do not let one pathological file consume the whole scan.
- Cache immutable trace results by repository identity + base SHA + path + line range + trace options.
- Cache GitHub artifacts by source ID and permission scope; use ETags where available.
- Make model calls optional and only after deterministic evidence collection.

## 7. What not to do

- Do not infer that old code is important because it is old.
- Do not infer a contributor has left from inactivity.
- Do not warn on every deletion.
- Do not present a risk probability without a labeled evaluation set.
- Do not execute repository code to assess a PR.
- Do not allow AI to approve, block or merge PRs in the initial product.
