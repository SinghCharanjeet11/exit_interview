"use client";

import { useEffect, useRef, useState } from "react";
import RichText from "@/components/RichText";
import { mdCode, mdRef, mdText } from "@exit-interview/core/markdown";
import { KIND_LABEL, shortDate } from "@/lib/demo";
import type { FollowUpData, FollowUpIntent } from "@/lib/app-types";

/** Follow-up spec, Req 4.1. The server enforces the same limit. */
const MAX_FOLLOW_UPS = 5;

/** Req 1.1: the suggested follow-ups, answered from history without a model. */
const SUGGESTED: { intent: Exclude<FollowUpIntent, "question">; label: string; hint: string }[] = [
  { intent: "discussion", label: "Show the whole discussion", hint: "Every comment on the linked issue and pull request" },
  { intent: "before", label: "What did the code look like before?", hint: "The lines each change replaced" },
  { intent: "reviews", label: "Who reviewed it?", hint: "What reviewers said, or that nobody did" },
  { intent: "earlier", label: "What happened before that?", hint: "Older changes to the same lines" },
];

interface Turn {
  id: number;
  asked: string;
  intent: FollowUpIntent;
  state: "loading" | "done" | "error";
  data?: FollowUpData;
  error?: string;
}

interface Props {
  slug: string;
  file: string;
  line: number;
  end?: number | null;
  onNotice: (msg: string) => void;
}

/**
 * "Still unsure?": a short conversation about the same lines (follow-up spec). Every reply comes
 * from the history of these lines and cites its sources; nothing is stored. A new selection
 * remounts this component, which starts a new conversation.
 */
export default function FollowUps({ slug, file, line, end, onNotice }: Props) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [lit, setLit] = useState<string | null>(null);
  const lastRef = useRef<HTMLDivElement>(null);
  const busy = turns.some((t) => t.state === "loading");
  const used = new Set(turns.filter((t) => t.state !== "error").map((t) => t.intent));
  const asked = turns.filter((t) => t.state === "done").length;
  const full = asked >= MAX_FOLLOW_UPS;
  const ranged = !!(end && end > line);

  useEffect(() => {
    lastRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [turns.length]);

  const ask = async (intent: FollowUpIntent, label: string, q?: string) => {
    if (busy || full) return;
    const id = Date.now();
    const earlier = turns.filter((t) => t.state === "done").map((t) => t.asked);
    setTurns((prev) => [...prev, { id, asked: label, intent, state: "loading" }]);
    try {
      const res = await fetch("/api/followup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo: slug, file, line, ...(ranged ? { endLine: end } : {}), intent, ...(q ? { question: q } : {}), earlier }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "That follow-up didn't work. Try again.");
      setTurns((prev) => prev.map((t) => (t.id === id ? { ...t, state: "done", data: json as FollowUpData } : t)));
    } catch (err) {
      setTurns((prev) => prev.map((t) => (t.id === id ? { ...t, state: "error", error: (err as Error).message } : t)));
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(toMarkdown(slug, file, line, end, turns));
      onNotice("Copied the follow-ups as Markdown.");
    } catch {
      onNotice("Copying was blocked by the browser. Select the text and copy it instead.");
    }
  };

  return (
    <section className="ans-section fu" aria-labelledby="fu-h">
      <div className="fu-head">
        <span className="fu-icon" aria-hidden>
          <svg viewBox="0 0 20 20" width="18" height="18">
            <path
              d="M4 4.5h12a1.5 1.5 0 011.5 1.5v7a1.5 1.5 0 01-1.5 1.5H9l-3.5 3v-3H4A1.5 1.5 0 012.5 13V6A1.5 1.5 0 014 4.5z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M8.2 8.2a1.9 1.9 0 113 1.5c-.6.4-1.2.8-1.2 1.6M10 12.9v.1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </span>
        <h3 id="fu-h">Still unsure?</h3>
      </div>
      <p className="fu-lead">
        Ask about this answer. Replies come only from the history of {ranged ? "these lines" : "this line"}, and every sentence links to its
        source.
      </p>

      {turns.length > 0 && (
        <div className="fu-thread" aria-live="polite">
          {turns.map((t, i) => (
            <div key={t.id} className="fu-turn" ref={i === turns.length - 1 ? lastRef : undefined}>
              <p className="fu-q">{t.asked}</p>
              {t.state === "loading" && <p className="fu-wait">Reading the history…</p>}
              {t.state === "error" && (
                <p className="fu-error" role="alert">
                  {t.error}
                </p>
              )}
              {t.state === "done" && t.data && <Reply data={t.data} lit={lit} setLit={setLit} />}
            </div>
          ))}
        </div>
      )}

      {!full ? (
        <>
          {SUGGESTED.some((s) => !used.has(s.intent)) && (
            <ul className="fu-suggest">
              {SUGGESTED.filter((s) => !used.has(s.intent)).map((s) => (
                <li key={s.intent}>
                  <button type="button" disabled={busy} title={s.hint} onClick={() => ask(s.intent, s.label)}>
                    {s.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form
            className="follow"
            onSubmit={(e) => {
              e.preventDefault();
              const q = question.trim();
              if (!q) return;
              setQuestion("");
              ask("question", q, q);
            }}
          >
            <label htmlFor="fu-question">Or ask your own question</label>
            <div className="fu-ask">
              <input
                id="fu-question"
                maxLength={300}
                placeholder="For example: why 204 and not 200?"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                disabled={busy}
              />
              <button type="submit" className="btn-amber" disabled={busy || !question.trim()}>
                Ask
              </button>
            </div>
          </form>
          <p className="fu-small">
            {asked > 0 ? `${MAX_FOLLOW_UPS - asked} of ${MAX_FOLLOW_UPS} follow-ups left. ` : ""}Questions aren&apos;t stored.
          </p>
        </>
      ) : (
        <p className="fu-small">
          That&apos;s {MAX_FOLLOW_UPS} follow-ups, the most for one selection. Pick the line again to start over, or ask someone who knows this code.
        </p>
      )}

      {asked > 0 && (
        <div className="ans-actions">
          <button type="button" className="btn-quiet" onClick={copy}>
            Copy follow-ups as Markdown
          </button>
        </div>
      )}
    </section>
  );
}

function Reply({ data, lit, setLit }: { data: FollowUpData; lit: string | null; setLit: (id: string | null) => void }) {
  const fresh = new Set(data.newIds);
  const byId = new Map(data.evidence.map((e) => [e.id, e]));
  const newSources = data.evidence.filter((e) => fresh.has(e.id));
  return (
    <div className="fu-reply">
      {data.related && <p className="fu-related">History doesn&apos;t answer this directly. These passages mention the same things:</p>}
      {data.answer.silent ? (
        <p className="ans-silent">{data.note ?? "History doesn't say."}</p>
      ) : (
        <ol className="sentences">
          {data.answer.sentences.map((s, i) => (
            <li key={i} className={s.cites.some((c) => c === lit) ? "is-lit" : undefined}>
              {s.kind === "interpretation" && (
                <span className="interp" title="A reading of the sources, not a fact they state">
                  Interpretation
                </span>
              )}
              <RichText text={s.text} />{" "}
              {s.cites.map((c) => {
                const e = byId.get(c);
                return (
                  <a
                    key={c}
                    className={`cite${lit === c ? " is-lit" : ""}`}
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
        {data.mode === "model"
          ? "Written by a language model from the history of these lines, then checked."
          : "Built from the history without a language model. Quotes are word for word."}
        {data.answer.removed > 0 && ` ${data.answer.removed} unsupported sentence${data.answer.removed === 1 ? "" : "s"} removed.`}
      </p>
      {data.rateLimited && <p className="ans-note">GitHub&apos;s rate limit was reached, so some discussion may be missing.</p>}
      {newSources.length > 0 && (
        <ol className="sources fu-sources" aria-label="New sources">
          {newSources.map((e) => (
            <li key={e.id} className={`source${lit === e.id ? " is-lit" : ""}`} onMouseEnter={() => setLit(e.id)} onMouseLeave={() => setLit(null)}>
              <span className="source-id">{e.id}</span>
              <div className="source-main">
                <a href={e.url} target="_blank" rel="noreferrer">
                  {e.title ?? e.url.replace("https://github.com/", "")}
                </a>
                <p>
                  {KIND_LABEL[e.kind]} · {e.author} · {shortDate(e.date)} · new in this reply
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Req 4.5: escaped like every other Markdown we produce. */
function toMarkdown(slug: string, file: string, line: number, end: number | null | undefined, turns: Turn[]): string {
  const where = end && end > line ? `${line}-${end}` : `${line}`;
  const out = [`### Follow-ups on ${mdCode(`${file}:${where}`)}`, ""];
  for (const t of turns) {
    if (t.state !== "done" || !t.data) continue;
    const d = t.data;
    const byId = new Map(d.evidence.map((e) => [e.id, e]));
    out.push(`**${mdText(t.asked)}**`, "");
    if (d.related) out.push("_History doesn't answer this directly. Related passages:_", "");
    if (d.answer.silent) out.push(`_${mdText(d.note ?? "History doesn't say.")}_`);
    for (const s of d.answer.sentences) {
      const refs = s.cites.map((c) => mdRef(c, byId.get(c)?.url)).join(" ");
      out.push(`- ${s.kind === "interpretation" ? "_Interpretation:_ " : ""}${mdText(s.text)} ${refs}`.trimEnd());
    }
    out.push("");
  }
  out.push(`_From the public history of ${slug}, via Exit Interview. Every sentence links to its source._`);
  return out.join("\n");
}
