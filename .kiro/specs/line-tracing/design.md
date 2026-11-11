# Design: Line tracing and evidence

## Flow

```
question + file + line
        │
        ▼
 trace.ts ── git log -L <line>,<line>:<file> ──► CommitInfo[] (with line diff)
        │                                         │
        │                     noise.ts ◄──────────┘  classify each commit
        ▼
 meaningful commits (origin, latest, others)
        │
        ▼
 github.ts ── /commits/{sha}/pulls ──► PR ── reviews, comments
        │                                └─ links.ts ──► issues
        ▼
 evidence.ts ──► Evidence[] (E1..En)
        │
        ▼
 prompt.ts ──► llm.ts ──► raw JSON ──► verify.ts ──► VerifiedAnswer
```

## Key decisions

### Use `git log -L` instead of repeated `git blame`
`git log -L` follows a line range through history in one call, including across
moves within the file. It returns each commit's patch for the range, which gives us
the old and new text of the line for whitespace-only detection (Req 2.2).

Output is parsed with control-character separators so that commit bodies containing
newlines cannot break parsing:
`%x1e%H%x1f%P%x1f%an%x1f%ae%x1f%aI%x1f%s%x1f%b%x1d` followed by the patch.

### Noise classification is a pure function
`classifyCommit(commit, lineChange) → { noise: boolean, reason }`. Pure, so it is
property-tested: whitespace-only changes are always noise; a change of any
non-whitespace token with a non-noise subject is never noise.

### Evidence ids are assigned once
Ids are assigned after deduplication by URL and sorted by date, so the same trace
always produces the same ids (deterministic prompts, cacheable answers).

### Graceful degradation
If GitHub fails, the bundle contains commits only. If the LLM fails, the UI still
shows the evidence trail.

## Error handling
- `TraceError` with codes: `PATH_OUTSIDE_REPO`, `LINE_OUT_OF_RANGE`, `FILE_NOT_FOUND`,
  `GIT_FAILED`.
- GitHub errors are caught per request and logged; they never fail the trace.

## Testing strategy
- Integration: build a throwaway git repo in a temp dir with a real commit,
  a formatting commit and a rename, then trace a line.
- Property-based (fast-check): noise classification, issue-link parsing, evidence id
  assignment, citation verification.
