# Before you merge: benchmark

Run with `npm run bench`. Rules version (policy) 2026-12-03. 30 scenarios, each a small repository built from scratch, checked offline against a stub GitHub that knows only the scenario's issues.

**The labels are ours.** The Exit Interview team wrote every scenario and decided what a careful reviewer would want. They are not judgements by the maintainers of any real project.

**Read the scores with that in mind.** The same team wrote the rules and the scenarios, so a high score mostly shows the rules do what we intended and keep doing it after changes. It is a regression benchmark, not evidence of accuracy on real repositories. Real accuracy needs labels from maintainers, which is what the feedback buttons under each warning collect.

## Results

| Measure | Result | Gate |
| --- | --- | --- |
| Scenarios matching their label | 30 of 30 | |
| High-priority precision (scenarios with a high warning that should have one) | 100% (13 of 13) | ≥ 80% |
| Positive scenarios with a high warning | 100% | reported |
| Negative scenarios with a high warning | 0 of 10 | 0 |
| Negative scenarios with any warning above low | 1 of 10 | reported |
| Duplicate lines across findings | 0% | < 5% |
| Partial scans that say so | 2 of 2 | all |
| Same sources and evidence label with and without a model | 19 of 19 | all |
| Answers whose citations all exist | 100% | 100% |
| Follow-up replies citing real sources, quoting them exactly and keeping source numbers (114 replies) | 100% | 100% |

## Scenarios

| ID | Group | Scenario | Label | Got | Result | Note |
| --- | --- | --- | --- | --- | --- | --- |
| P01 | positive | Removes a retry that closed an outage issue | high | high/strong | pass |  |
| P02 | positive | Removes HTML escaping added for XSS | high | high/partial | pass |  |
| P03 | positive | Removes a guard whose commit also added a regression test | high | high/partial | pass |  |
| P04 | positive | Removes a crash fix that links an issue without closing it | high | high/partial | pass |  |
| P05 | positive | Rewrites a squash-merged fix (#21) | high | high/partial | pass | Evidence was partial, labelled strong. |
| P06 | positive | Lowers a timeout in config that closed a load issue | high | high/strong | pass |  |
| P07 | positive | Removes a browser workaround that closed a Safari bug | high | high/strong | pass |  |
| P08 | positive | Removes redirect validation that closed an open-redirect report | high | high/strong | pass |  |
| P09 | positive | Rewrites a rounding rule that fixed wrong totals | high | high/strong | pass |  |
| P10 | positive | Deletes a whole file that prevents double charges | high | high/strong | pass |  |
| N01 | negative | Removes a line from an undocumented initial commit | quiet | no warning | pass |  |
| N02 | negative | Removes a line last touched by a typo fix | quiet | no warning | pass |  |
| N03 | negative | Rewrites a README paragraph | quiet | medium/partial | pass |  |
| N04 | negative | Removes an old test assertion | quiet | no warning | pass |  |
| N05 | negative | Deletes a helper that was never explained | quiet | no warning | pass |  |
| N06 | negative | Removes lines last changed by a lint commit | quiet | no warning | pass |  |
| N07 | negative | Removes a dependency last touched by a version bump | quiet | no warning | pass |  |
| N08 | negative | Removes only blank lines and braces | quiet | no warning | pass |  |
| N09 | negative | Regenerates a lock file and a build bundle | quiet | no warning | pass |  |
| N10 | negative | Renames a documented file without changing it | quiet | no warning | pass |  |
| A01 | ambiguous | Removes a retry count explained only in the commit body | warn | medium/partial | pass |  |
| A02 | ambiguous | Removes caching linked to a discussion issue | warn | medium/partial | pass |  |
| A03 | ambiguous | Removes an IE11 polyfill | warn | medium/partial | pass |  |
| A04 | ambiguous | Removes a header that was restored by a revert | warn | medium/partial | pass |  |
| A05 | ambiguous | Rewrites a reviewed default from a squash-merged pull request | warn | medium/strong | pass |  |
| H01 | history-limited | Shallow clone: the reason is older than the clone | quiet | no warning | pass |  |
| H02 | history-limited | The linked issue was deleted | high | high/partial | pass |  |
| H03 | history-limited | GitHub unavailable (offline) | high | high/partial | pass |  |
| H04 | history-limited | Code moved to another file in a move-only commit | high | high/strong | pass |  |
| H05 | history-limited | A file too large to trace | quiet | no warning | pass |  |

## Known misses and disagreements

A scenario can match its label and still disagree on the evidence label; both kinds are listed.

- **P05** Rewrites a squash-merged fix (#21). Evidence was partial, labelled strong. Label: A documented bug fix merged through a pull request.

## How to read it

- **high**: the scenario should produce at least one high-priority warning. **warn**: at least one warning above low. **quiet**: no high-priority warning.
- Precision is counted per scenario: a scenario with a high warning is correct when its label is high or warn.
- History-limited scenarios test honesty, not recall: when history is cut short or a file is skipped, the report must say so.
- Every scenario's definition, with its commits, issues and label, is in `bench/scenarios.ts`.
