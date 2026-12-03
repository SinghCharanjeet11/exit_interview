# 07 — UX and Design System

## 1. Design direction

**Engineering Intelligence:** calm, precise, information-dense but readable. The interface should feel like a serious developer tool, not a generic AI landing page or a game dashboard.

Keep the existing graphite + amber identity and Geist type system. Improve hierarchy and spacing before replacing the visual language. A redesign right before submission creates unnecessary regression risk.

## 2. Colour tokens

| Token | Hex | Use |
|---|---|---|
| `bg-canvas` | `#0B0D10` | Main background |
| `bg-surface` | `#14181E` | Cards / panels |
| `bg-elevated` | `#1B2129` | Popovers / raised panels |
| `border-subtle` | `#29313B` | Dividers / panel borders |
| `text-primary` | `#F3F4F6` | Main copy |
| `text-secondary` | `#9CA3AF` | Supporting copy |
| `brand-amber` | `#F5A623` | Primary actions / selected state |
| `brand-amber-hover` | `#D58A18` | Hover/pressed state |
| `status-success` | `#34D399` | Confirmed success only |
| `status-warning` | `#FBBF24` | Medium caution |
| `status-critical` | `#F87171` | High-priority warning |
| `status-info` | `#60A5FA` | Informational state |

Do not use amber for every button, badge and border. Use semantic status colours consistently and pair colour with text/icon labels.

## 3. Typography

- Primary UI: Geist Sans (already used).
- Code: Geist Mono.
- Optional marketing display face: Manrope, only if it is visually tested and does not create unnecessary font loading.
- Do not replace the entire Geist system just to make the app look different.

Suggested scale:

| Role | Size |
|---|---:|
| Landing hero | 48–60 px desktop; responsive down to 36 px |
| Page title | 28–32 px |
| Section title | 18–22 px |
| Body | 14–16 px |
| Metadata | 12–13 px |
| Code | 13–14 px |

Prioritize line-height and contrast for long explanations; do not make all text tiny to fit more metrics.

## 4. Core screens

### Explain

Desktop layout:
- Left: repository/file navigation.
- Centre: code editor and selected line/range.
- Right: explanation and evidence panel.

Right-panel order:
1. One-sentence answer.
2. Evidence quality and mode (model / evidence-only).
3. Historical origin and date.
4. Related PR/review/issue.
5. Interpretation and unknowns.
6. Copy/share actions.

### Before you merge

Top summary:
- Files analyzed.
- Removed ranges checked.
- Findings by priority.
- Files/ranges skipped and reason.

Finding card:
- Priority label + evidence-quality label (separate).
- File and old line range.
- Short explanation.
- Triggering historical signal.
- Source links.
- Suggested verification action.

Do not show a “safe” green badge just because no finding was detected. Use “No relevant historical evidence found”.

### Knowledge at risk / People

Show:
- Knowledge concentration by area.
- Contributors with evidence-backed activity.
- Files with only one observed contributor in the selected period.
- Handover status/action.
- Data window and limitations.

Replace ambiguous “left company” wording with “inactive in repository history” unless employment departure is explicitly known.

## 5. Interaction principles

- Make every citation clickable and reveal source type, date and excerpt.
- Explain why a warning fired; never rely on colour alone.
- Let users dismiss/report noisy warnings with a reason.
- Keep long source excerpts collapsed by default.
- Use loading skeletons for trace/retrieval phases and show which phase is running.
- Preserve selected repository/revision/path in URL state where safe.
- Add keyboard navigation and visible focus states.
- Support reduced-motion preferences.

## 6. Motion

Good:
- Subtle 120–200 ms panel transitions.
- Highlight traced line with restrained amber tint.
- Expand/collapse evidence groups smoothly.
- Small completion state after a scan.

Avoid:
- Constant pulsing/glowing.
- Large 3D hero elements in the workspace.
- Decorative motion that delays first value.
- Parallax that harms keyboard, mobile or reduced-motion use.

## 7. Accessibility and responsive behaviour

- Maintain readable text/background contrast.
- Do not encode risk solely by colour.
- All editor controls and evidence links must be keyboard accessible.
- Screen-reader labels should distinguish priority from evidence quality.
- At narrow widths, stack code and evidence panels rather than forcing unusable side-by-side columns.
- Provide an explicit empty state for repositories with insufficient history.

## 8. Landing page message hierarchy

Suggested headline:

> Before you delete that line, know its story.

Supporting copy:

> Exit Interview connects code to the commits, reviews and issues that shaped it—so teams can understand old decisions, review risky changes and preserve engineering knowledge.

Primary CTA: `Try a real repository`  
Secondary CTA: `See how it works`

Keep Sam's story if it is already part of the product narrative, but ensure the product's value is clear before the visitor has to watch a long animation.
