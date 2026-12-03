"use client";

import Image from "next/image";
import { Fragment, useEffect, useMemo, useState } from "react";
import ListenButton from "@/components/ListenButton";
import RichText from "@/components/RichText";
import { useSpeech } from "@/lib/use-speech";
import { mdCode, mdFence, mdRef, mdText } from "@exit-interview/core/markdown";
import { KIND_LABEL, monthYear, shortDate, type DemoEvidence } from "@/lib/demo";
import { EVIDENCE_LABEL, initials, NOISE_LABEL, plural, type AnswerAssessment, type ExplainResult } from "@/lib/app-types";

const SILENT = "No commit, review or issue explains this line yet. Rather than guess, Exit Interview says nothing.";

/* ---------------- suggestions: lines worth asking about ---------------- */

const KNOWN: Record<string, number[]> = { "expressjs/cors lib/index.js": [12, 30, 6] };

function suggest(slug: string, file: string, lines: string[]): number[] {
  const known = KNOWN[`${slug.toLowerCase()} ${file}`];
  if (known) return known.filter((n) => n <= lines.length);
  const scored = lines
    .map((raw, i) => {
      const t = raw.trim();
      if (t.length < 8 || t.length > 90 || /^(\/\/|#|\*|\/\*|import |from |export \{|\}|\)|<\/)/.test(t)) return null;
      let s = 0;
      if (/\b\d{2,}\b/.test(t)) s += 3;
      if (/(['"`]).+\1/.test(t)) s += 1;
      if (/\bif\s*\(|\bwhile\b|\?\s|&&|\|\|/.test(t)) s += 2;
      if (/\b(retry|timeout|limit|max|min|delay|status|legacy|hack|workaround|todo)\b/i.test(t)) s += 3;
      return s > 1 ? { n: i + 1, s } : null;
    })
    .filter((x): x is { n: number; s: number } => !!x)
    .sort((a, b) => b.s - a.s);
  const picked: number[] = [];
  for (const c of scored) {
    if (picked.every((p) => Math.abs(p - c.n) > 4)) picked.push(c.n);
    if (picked.length === 3) break;
  }
  return picked.sort((a, b) => a - b);
}

/* ---------------- markdown for a pull request or a handover note ---------------- */

const where = (line: number, end?: number | null) => (end && end > line ? `${line}-${end}` : `${line}`);

function toMarkdown(slug: string, file: string, line: number, end: number | null | undefined, code: string, r: ExplainResult) {
  const ev = new Map(r.evidence.map((e) => [e.id, e]));
  // Quotes, model sentences, names and titles are untrusted: escape them before they are pasted anywhere.
  const out = [`### Why ${mdCode(`${file}:${where(line, end)}`)} exists`, "", ...mdFence(code.trim()), ""];
  if (r.assessment) out.push(`**${EVIDENCE_LABEL[r.assessment.quality]}.** ${r.assessment.reason}`, "");
  if (r.answer.silent) out.push(`_${SILENT}_`);
  else
    for (const s of r.answer.sentences) {
      const refs = s.cites.map((c) => mdRef(c, ev.get(c)?.url)).join(" ");
      out.push(`- ${s.kind === "interpretation" ? "_Interpretation:_ " : ""}${mdText(s.text)} ${refs}`.trimEnd());
    }
  if (r.assessment?.unknowns.length) {
    out.push("", "What history can't tell:");
    for (const u of r.assessment.unknowns) out.push(`- ${u}`);
  }
  const cited = new Set(r.answer.sentences.flatMap((s) => s.cites));
  const sources = r.evidence.filter((e) => cited.has(e.id));
  if (sources.length) {
    out.push("", "Sources:");
    for (const e of sources) out.push(`- ${e.id}: ${KIND_LABEL[e.kind]} by ${mdText(e.author)}, ${shortDate(e.date)}: ${mdRef(e.url, e.url)}`);
  }
  out.push("", `_From the public history of ${slug}, via Exit Interview. Every sentence links to its source._`);
  return out.join("\n");
}

/* ---------------- small pieces ---------------- */

function KindIcon({ kind }: { kind: DemoEvidence["kind"] }) {
  const d: Record<DemoEvidence["kind"], string> = {
    commit: "M8 5a3 3 0 100 6 3 3 0 000-6zM1 8h4M11 8h4",
    "pull-request": "M4 3v10M4 3a1.5 1.5 0 100 .1M12 13a1.5 1.5 0 100-.1M12 11.5V7a2 2 0 00-2-2H7m0 0l2-2M7 5l2 2",
    "review-comment": "M2 3h12v8H6l-3 3v-3H2z",
    comment: "M2 3h12v8H6l-3 3v-3H2z",
    issue: "M8 2a6 6 0 100 12A6 6 0 008 2zM8 7.5v.5",
  };
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden className="kind-icon">
      <path d={d[kind]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const STEPS = [
  { title: "Trace the line", what: "Follow it back through every commit that changed it." },
  { title: "Skip the noise", what: "Set aside commits that only reformatted, moved or bumped it." },
  { title: "Read the discussion", what: "Fetch the pull requests, reviews and issues those commits point to." },
  { title: "Write with sources", what: "Every sentence must cite one. Sentences that can't are deleted." },
];

/** Evidence-trust spec, Req 1–2: how well history supports the answer, and what it can't say. */
function Assessment({ a }: { a: AnswerAssessment }) {
  return (
    <div className={`assess is-${a.quality}`}>
      <p className="assess-head">
        <span className={`badge q-${a.quality}`}>{EVIDENCE_LABEL[a.quality]}</span>
        <span className="assess-reason">{a.reason}</span>
      </p>
      {a.unknowns.length > 0 && (
        <details className="assess-unknowns">
          <summary>What history can&apos;t tell you ({a.unknowns.length})</summary>
          <ul>
            {a.unknowns.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Working({ line, end, code }: { line: number; end?: number | null; code: string }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const ids = [700, 1700, 3000].map((ms, i) => setTimeout(() => setTick(i + 1), ms));
    return () => ids.forEach(clearTimeout);
  }, [line]);
  return (
    <div className="ans-working" aria-live="polite">
      <h2 className="ans-title">{end && end > line ? `Reading the history of lines ${line}–${end}…` : `Reading the history of line ${line}…`}</h2>
      {code.trim() && <pre className="ans-quote">{code.trim()}</pre>}
      <ol className="stages compact">
        {STEPS.map((s, i) => (
          <li key={s.title} className={`stage is-${i < tick ? "done" : i === tick ? "active" : "todo"}`}>
            <span className="stage-dot" aria-hidden />
            <span className="stage-label">
              {s.title}
              <span className="stage-what">{s.what}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="skeleton" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <p className="ans-small">The first question in a repository takes a few seconds. Later ones reuse what was fetched.</p>
    </div>
  );
}

/* ---------------- the panel ---------------- */

interface Props {
  slug: string;
  file: string | null;
  lines: string[] | null;
  line: number | null;
  /** Last line of a selected range. */
  end?: number | null;
  asking: boolean;
  result: ExplainResult | null;
  error: string;
  onPick: (n: number) => void;
  onAsk: (question: string) => void;
  onNotice: (msg: string) => void;
}

export default function AnswerPanel({ slug, file, lines, line, end, asking, result, error, onPick, onAsk, onNotice }: Props) {
  const [lit, setLit] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  // Reading the answer aloud; a new line or a new answer stops it.
  const speech = useSpeech(result ? `${file}:${line}:${result.answer.sentences.length}:${result.mode}` : null);
  const [openNoise, setOpenNoise] = useState<Set<number>>(new Set());
  const suggestions = useMemo(() => (file && lines ? suggest(slug, file, lines) : []), [slug, file, lines]);
  const ranged = !!(line && end && end > line);
  const code = line && lines ? (ranged ? lines.slice(line - 1, end!).join("\n") : (lines[line - 1] ?? "")) : "";

  useEffect(() => {
    setOpenNoise(new Set());
    setLit(null);
  }, [result]);

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotice(done);
    } catch {
      onNotice("Copying was blocked by the browser. Select the text and copy it instead.");
    }
  };

  if (!line && !asking) {
    return (
      <aside className="answer-pane" aria-label="Explanation">
        <div className="ans-idle">
          <div className="ans-art">
            <Image src="/story/scene-4-sm.webp" alt="" width={800} height={447} sizes="420px" />
          </div>
          <h2 className="ans-title">Pick a line you&apos;re curious about.</h2>
          <p className="ans-text">
            Exit Interview follows it back through every commit, reads the pull requests and issues behind it, and tells you why it was written.
            Every sentence links to its source.
          </p>
          {suggestions.length > 0 && lines && (
            <>
              <p className="ans-label">Good places to start in this file</p>
              <ul className="suggest">
                {suggestions.map((n) => (
                  <li key={n}>
                    <button type="button" onClick={() => onPick(n)}>
                      <span className="suggest-no">{n}</span>
                      <code>{lines[n - 1]?.trim()}</code>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="ans-small">
            Tip: move through the code with <kbd>↑</kbd> <kbd>↓</kbd> and press <kbd>Enter</kbd> to ask. <kbd>Shift</kbd>-click a second line to
            ask about a whole block.
          </p>
        </div>
      </aside>
    );
  }

  if (asking && line) {
    return (
      <aside className="answer-pane" aria-label="Explanation">
        <Working line={line} end={end} code={code} />
      </aside>
    );
  }

  if (error) {
    return (
      <aside className="answer-pane" aria-label="Explanation">
        <div className="ans-error" role="alert">
          <h2 className="ans-title">That didn&apos;t work</h2>
          <p className="ans-text">{error}</p>
          {line && (
            <button type="button" className="btn-quiet" onClick={() => onPick(line)}>
              Ask about line {line} again
            </button>
          )}
        </div>
      </aside>
    );
  }

  if (!result || !line || !file) return <aside className="answer-pane" aria-label="Explanation" />;

  const writer = result.history.find((h) => !h.noise);
  // The spoken version starts with one intro sentence about the writer, then the answer.
  const spokenOffset = writer ? 1 : 0;
  const writerCommit = writer ? result.evidence.find((e) => e.kind === "commit" && e.url.endsWith(writer.sha)) : undefined;
  const cited = new Set(result.answer.sentences.flatMap((s) => s.cites));
  const sources = [...result.evidence].sort((a, b) => Number(cited.has(b.id)) - Number(cited.has(a.id)));

  // Fold runs of noise commits into one line each.
  const groups: { noise: boolean; items: ExplainResult["history"] }[] = [];
  for (const h of result.history) {
    const last = groups.at(-1);
    if (last && last.noise && h.noise) last.items.push(h);
    else groups.push({ noise: h.noise, items: [h] });
  }

  return (
    <aside className="answer-pane" aria-label="Explanation">
      <section className="ans-head">
        <h2 className="ans-title">{ranged ? `Why lines ${line}–${end} exist` : `Why line ${line} exists`}</h2>
        {code.trim() && <pre className={`ans-quote${ranged ? " is-range" : ""}`}>{ranged ? code.replace(/^\n+|\s+$/g, "") : code.trim()}</pre>}
        {writer && (
          <div className="writer">
            <span className="avatar is-amber" aria-hidden>
              {initials(writer.author)}
            </span>
            <p>
              Written by <strong>{writer.author}</strong> in {monthYear(writer.date)}
              <span className="writer-commit">
                {writerCommit ? (
                  <a href={writerCommit.url} target="_blank" rel="noreferrer">
                    {writer.sha.slice(0, 7)}
                  </a>
                ) : (
                  writer.sha.slice(0, 7)
                )}{" "}
                · “{writer.subject}”
              </span>
            </p>
          </div>
        )}
      </section>

      <section className="ans-body">
        {result.assessment && <Assessment a={result.assessment} />}
        {result.answer.silent ? (
          <p className="ans-silent">{SILENT}</p>
        ) : (
          <ol className="sentences">
            {result.answer.sentences.map((s, i) => (
              <li key={i} className={[s.cites.some((c) => c === lit) ? "is-lit" : "", speech.current === i + spokenOffset ? "is-speaking" : ""].filter(Boolean).join(" ") || undefined}>
                {s.kind === "interpretation" && (
                  <span className="interp" title="A reading of the sources, not a fact they state">
                    Interpretation
                  </span>
                )}
                <RichText text={s.text} />{" "}
                {s.cites.map((c) => {
                  const e = result.evidence.find((x) => x.id === c);
                  return (
                    <a
                      key={c}
                      className={`cite${lit === c || speech.current === i + spokenOffset ? " is-lit" : ""}`}
                      href={e?.url}
                      target="_blank"
                      rel="noreferrer"
                      onMouseEnter={() => setLit(c)}
                      onMouseLeave={() => setLit(null)}
                      onFocus={() => setLit(c)}
                      onBlur={() => setLit(null)}
                      aria-label={`Source ${c}: ${e ? `${KIND_LABEL[e.kind]} by ${e.author}` : c}`}
                    >
                      {c}
                    </a>
                  );
                })}
              </li>
            ))}
          </ol>
        )}
        <p className="ans-mode">
          {result.mode === "model"
            ? "Summary written by a language model from the sources below, then checked: sentences without a source were removed."
            : "Built from the public history without a language model. Quotes are word for word."}
          {result.answer.removed > 0 && ` ${plural(result.answer.removed, "unsupported sentence")} removed.`}
        </p>
        {result.rateLimited && <p className="ans-note">GitHub&apos;s rate limit was reached, so only commit messages were read. Set GITHUB_TOKEN on the server for full answers.</p>}

        <div className="ans-actions">
          {!result.answer.silent && (
            <ListenButton
              speech={speech}
              className="btn-quiet"
              label="Listen to the answer"
              sentences={[...(writer ? [`Line ${line}. Written by ${writer.author} in ${monthYear(writer.date)}.`] : []), ...result.answer.sentences.map((s) => s.text)]}
            />
          )}
          <button type="button" className="btn-quiet" onClick={() => copy(toMarkdown(slug, file, line, end, code, result), "Copied as Markdown. Paste it into a pull request or a handover note.")}>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
              <rect x="5" y="5" width="8.5" height="8.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M3 10.5V3.5A1 1 0 014 2.5h7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Copy as Markdown
          </button>
          <button type="button" className="btn-quiet" onClick={() => copy(window.location.href, ranged ? "Link copied. It opens these exact lines." : "Link copied. It opens this exact line.")}>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
              <path d="M7 9a3 3 0 004.2.3l2-2a3 3 0 00-4.2-4.2l-.8.8M9 7a3 3 0 00-4.2-.3l-2 2a3 3 0 004.2 4.2l.8-.8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            {ranged ? "Copy link to lines" : "Copy link to line"}
          </button>
        </div>

        {result.mode === "model" && (
          <form
            className="follow"
            onSubmit={(e) => {
              e.preventDefault();
              if (question.trim()) onAsk(question.trim());
            }}
          >
            <label htmlFor="question">Ask something specific about this line</label>
            <div className="follow-row">
              <input id="question" placeholder="For example: why 204 and not 200?" value={question} onChange={(e) => setQuestion(e.target.value)} />
              <button type="submit" className="btn-amber" disabled={!question.trim()}>
                Ask
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="ans-section" aria-labelledby="src-h">
        <h3 id="src-h">
          Sources <span>{result.evidence.length}</span>
        </h3>
        <ol className="sources">
          {sources.map((e) => (
            <li
              key={e.id}
              className={`source${lit === e.id ? " is-lit" : ""}${cited.has(e.id) ? "" : " is-unused"}`}
              onMouseEnter={() => setLit(e.id)}
              onMouseLeave={() => setLit(null)}
            >
              <span className="source-id">{e.id}</span>
              <div className="source-main">
                <a href={e.url} target="_blank" rel="noreferrer">
                  {e.title ?? e.url.replace("https://github.com/", "")}
                </a>
                <p>
                  <KindIcon kind={e.kind} /> {KIND_LABEL[e.kind]} · {e.author} · {shortDate(e.date)}
                  {!cited.has(e.id) && " · read, not quoted"}
                </p>
                {e.basis && <p className="source-basis">{e.basis}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="ans-section" aria-labelledby="hist-h">
        <h3 id="hist-h">
          {ranged ? "Every commit that changed these lines" : "Every commit that changed this line"} <span>{result.history.length}</span>
        </h3>
        <ol className="timeline">
          {groups.map((g, gi) =>
            g.noise ? (
              <li key={gi} className="tl-noise">
                <button
                  type="button"
                  aria-expanded={openNoise.has(gi)}
                  onClick={() =>
                    setOpenNoise((prev) => {
                      const next = new Set(prev);
                      if (next.has(gi)) next.delete(gi);
                      else next.add(gi);
                      return next;
                    })
                  }
                >
                  {plural(g.items.length, "commit")} skipped as noise ({[...new Set(g.items.map((h) => NOISE_LABEL[h.noiseReason ?? ""] ?? "noise"))].join(", ")})
                </button>
                {openNoise.has(gi) && (
                  <ol>
                    {g.items.map((h) => (
                      <li key={h.sha}>
                        <code>{h.sha.slice(0, 7)}</code> <s>{h.subject}</s>
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            ) : (
              <Fragment key={gi}>
                {g.items.map((h) => (
                  <li key={h.sha} className={h === writer ? "tl-writer" : undefined}>
                    <span className="tl-dot" aria-hidden />
                    <div>
                      <p className="tl-subject">{h.subject}</p>
                      <p className="tl-meta">
                        <code>{h.sha.slice(0, 7)}</code> · {h.author} · {monthYear(h.date)}
                        {h === writer && <span className="tl-badge">{ranged ? "last meaningful change" : "wrote this line"}</span>}
                      </p>
                    </div>
                  </li>
                ))}
              </Fragment>
            ),
          )}
        </ol>
      </section>
    </aside>
  );
}
