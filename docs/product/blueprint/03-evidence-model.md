# 03 — Evidence Model and Provenance

## 1. Why this module is foundational

The product's main asset is not the generated paragraph. It is the traceable chain from a current code line/change to historical artifacts that support a claim. Explain, Before you merge and Handover must share this model.

## 2. Evidence source types

| Type | Example | What it can establish | What it cannot establish alone |
|---|---|---|---|
| Git commit | Patch, author, date, message | A change occurred; message intent as written | That the message is complete or correct |
| Line trace | `git log -L`, blame | Historical origin/evolution of a range | Runtime impact of removing it |
| Pull request | PR body, changed files, merge commit | Review context and stated purpose | That every comment was accepted |
| Review comment | Reviewer discussion | Concerns or rationale raised | That concern was resolved or still applies |
| Issue | Bug/feature/security report | Reported problem and expected behaviour | That report maps perfectly to current code |
| Test | Test name, assertion, changed test | An encoded expectation exists | Full behavioural coverage |
| Ownership/activity | Contributor history | Who has contributed to an area | Who is currently employed or expert |
| Runtime incident (future) | Sentry/event link | A production symptom occurred | Root cause without further evidence |

## 3. Evidence record contract

Every retrieved item should be normalized into a stable record. Suggested TypeScript-like schema:

```ts
 type EvidenceRecord = {
   id: string;                    // stable internal ID
   kind: "commit" | "pull_request" | "review" | "issue" | "test" | "ownership" | "incident";
   repository: string;
   revision?: string;             // SHA or immutable source revision where possible
   sourceUrl?: string;
   title?: string;
   excerpt?: string;              // bounded and secret-redacted
   author?: string;
   occurredAt?: string;
   retrievedAt: string;
   relation: "introduced" | "modified" | "discussed" | "tested" | "owned" | "related";
   relationBasis: string;         // deterministic explanation of the linkage
   accessScope: "public" | "authorized-private" | "local-only";
   freshness: "current" | "historical" | "unknown";
 };
```

The `relationBasis` must state how the evidence was linked (e.g. commit SHA linked to merged PR; commit message references issue; line range traced to commit). Do not store a vague “AI thinks related” as the only relation basis.

## 4. Separate facts, interpretations and recommendations

Each answer/finding should be decomposed into:

- **Fact:** directly supported by one or more sources.
- **Interpretation:** a cautious explanation derived from facts; explicitly labeled.
- **Potential consequence:** a plausible outcome to verify, not a proven effect.
- **Recommendation:** a human action such as inspect, test or consult an owner.
- **Unknown:** context that the available evidence cannot resolve.

Example:

- Fact: “Commit `abc123` added this guard and its message references issue #418.”
- Fact: “The linked PR review discusses rejecting unknown origins.”
- Interpretation: “The guard appears to have been added as an access-control boundary.”
- Potential consequence: “Removing it may allow requests that were previously rejected.”
- Recommendation: “Verify the current origin policy and add/retain a regression test before merging.”
- Unknown: “The repository history does not prove whether a newer control now replaces this guard.”

## 5. Evidence quality (not bug probability)

Use an ordinal evidence-quality label:

- **Strong:** direct line/range-to-commit trace plus relevant PR/issue/review/test evidence that clearly describes the behaviour.
- **Partial:** reliable Git trace exists, but discussion is absent, inaccessible or ambiguous; or linked artifacts are only indirectly related.
- **Weak:** only generic commit metadata, author/date, vague message or indirect matches are available.
- **Unavailable:** repository history or required source is inaccessible.

Do not average evidence quality into a hidden numeric confidence score. State why the label was assigned.

## 6. Freshness and staleness

- Record source `retrievedAt` and source revision.
- Recompute current-code context when the base/head revision changes.
- Historical rationale does not expire, but its relevance to current code can become stale.
- If the original guard has been replaced or its surrounding logic materially changed, mark the old explanation “historical; current applicability unverified”.
- Never use a cache entry from another permission context or repository revision.

## 7. Claim-to-evidence mapping

Every factual sentence must reference one or more `EvidenceRecord.id` values. The verifier should reject citations that do not exist, point to another repository/revision, or fail to support the claim type.

Suggested claim classes:

- `origin_claim`: line/range attribution.
- `intent_claim`: stated purpose in message/PR/issue.
- `review_claim`: reviewer raised a concern.
- `test_claim`: an assertion exists and what it asserts.
- `ownership_claim`: contributor activity in a defined time window.
- `impact_hypothesis`: possible effect, which must be phrased as uncertain and cannot be presented as a fact.

## 8. Data-quality rules

- Preserve immutable identifiers (commit SHA, issue/PR number, file path at revision).
- Do not merge two authors just because names match; use stable account identity where available.
- Treat deleted/edited GitHub content as unavailable if no longer accessible; do not reconstruct it from model memory.
- Redact secrets from excerpts before persistence or model submission.
- Keep raw source payloads only as long as needed; prefer normalized minimal records.
- Clearly label inferred links and allow the user to inspect the reason for the linkage.
