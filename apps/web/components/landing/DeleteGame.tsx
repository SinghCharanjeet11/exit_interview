"use client";

import { useRef, useState } from "react";
import ListenButton from "@/components/ListenButton";
import raw from "@/data/delete-demo.json";
import { monthYear } from "@/lib/demo";
import { useSpeech } from "@/lib/use-speech";

/**
 * "Try to delete it": a small editor with real code. Press the bin next to any line and Exit
 * Interview says what history knows about it, exactly as the change check would. Every verdict
 * was recorded by scripts/build-delete-demo.ts running the engine on the real repository.
 */

type Ref = { number: number; kind: string; title?: string; url: string; closing: boolean };
type Line = {
  n: number;
  text: string;
  kind: "trivial" | "documented" | "quiet" | "unknown";
  writer?: { author: string; date: string; subject: string; sha: string; url: string };
  refs?: Ref[];
};
const data = raw as { repo: string; file: string; sha: string; recordedAt: string; lines: Line[] };

type Verdict = { line: Line; state: "warned" | "deleted" };

/** The reference worth naming: a titled issue, else a titled pull request, else the first one. */
function leadRef(refs: Ref[] = []) {
  const titled = refs.filter((r) => r.title);
  return titled.find((r) => r.kind === "issue") ?? titled[0] ?? refs[0] ?? null;
}

function verdictText(l: Line, state: Verdict["state"]): string[] {
  const w = l.writer;
  if (l.kind === "documented" && w) {
    const ref = leadRef(l.refs);
    const what = ref ? `${ref.kind === "pull-request" ? "pull request" : "issue"} #${ref.number}${ref.title ? `: "${ref.title}"` : ""}` : `a commit that explains itself: "${w.subject}"`;
    if (state === "deleted") return ["Deleted anyway.", `If ${ref ? `#${ref.number}` : "that bug"} comes back, this is where to look: ${w.author} added it in ${monthYear(w.date)} to settle ${what}.`];
    return ["Wait. This line was written on purpose.", `${w.author} added it in ${monthYear(w.date)} to settle ${what}.`];
  }
  if (l.kind === "quiet" && w) return ["Deleted.", `No reason on record. ${w.author} wrote it in ${monthYear(w.date)} in a commit titled "${w.subject}", with no linked issue.`];
  if (l.kind === "trivial") return ["Deleted.", "A blank line or punctuation. Nothing to check."];
  return ["Deleted.", "History has nothing to say about this line."];
}

export default function DeleteGame() {
  const [gone, setGone] = useState<Set<number>>(new Set());
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [ignored, setIgnored] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const speech = useSpeech(verdict ? `${verdict.line.n}:${verdict.state}` : null);

  const remove = (l: Line) => {
    if (verdict?.state === "warned") return; // answer the open warning first
    if (l.kind === "documented") {
      setVerdict({ line: l, state: "warned" });
    } else {
      setGone((g) => new Set(g).add(l.n));
      setVerdict({ line: l, state: "deleted" });
    }
    requestAnimationFrame(() => panel.current?.focus({ preventScroll: true }));
  };

  const keep = () => setVerdict(null);
  const deleteAnyway = () => {
    if (!verdict) return;
    setGone((g) => new Set(g).add(verdict.line.n));
    setIgnored((n) => n + 1);
    setVerdict({ line: verdict.line, state: "deleted" });
  };
  const undo = () => {
    if (!verdict) return;
    setGone((g) => {
      const next = new Set(g);
      next.delete(verdict.line.n);
      return next;
    });
    if (verdict.line.kind === "documented") setIgnored((n) => Math.max(0, n - 1));
    setVerdict(null);
  };
  const reset = () => {
    setGone(new Set());
    setIgnored(0);
    setVerdict(null);
  };

  const pending = verdict?.state === "warned" ? verdict.line.n : null;
  const [title = "", body = ""] = verdict ? verdictText(verdict.line, verdict.state) : [];
  const ref = verdict ? leadRef(verdict.line.refs) : null;

  return (
    <div className="dg" aria-label={`Try to delete a line of ${data.file}`} role="group">
      <div className="ui-head">
        <b>
          {data.file} · {data.repo}
        </b>
        <span aria-live="polite">
          {gone.size ? `${gone.size} deleted${ignored ? ` · ${ignored} warning${ignored === 1 ? "" : "s"} ignored` : ""}` : "press a bin"}
        </span>
      </div>

      <ol className="dg-code" role="list" tabIndex={0} data-scroll-region aria-label={`${data.file}, first ${data.lines.length} lines`}>
        {data.lines.map((l) => {
          const isGone = gone.has(l.n);
          return (
            <li key={l.n} className={`dg-row${isGone ? " is-gone" : ""}${pending === l.n ? " is-pending" : ""}`}>
              <em aria-hidden>{l.n}</em>
              <code>{l.text || " "}</code>
              {!isGone && (
                <button
                  type="button"
                  className="dg-bin"
                  aria-label={`Delete line ${l.n}${l.text.trim() ? `: ${l.text.trim()}` : " (blank)"}`}
                  onClick={() => remove(l)}
                  disabled={pending !== null}
                >
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
                    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              )}
            </li>
          );
        })}
      </ol>

      <div ref={panel} className={`dg-panel${verdict ? ` is-${verdict.state} kind-${verdict.line.kind}` : ""}`} tabIndex={-1} aria-live="polite">
        {!verdict ? (
          <p className="dg-hint">
            Pick a line that looks unnecessary and press its bin. Try <b>line 12</b>, or the RegExp check on <b>line 29</b>.
          </p>
        ) : (
          <>
            <p className="dg-title">
              <span className="dg-line">Line {verdict.line.n}</span> {title}
            </p>
            <p className="dg-body">{body}</p>
            {verdict.line.writer && (verdict.line.kind === "documented" || verdict.line.kind === "quiet") && (
              <p className="dg-links">
                <a href={verdict.line.writer.url} target="_blank" rel="noreferrer" className="dg-chip">
                  <span className="mono">{verdict.line.writer.sha.slice(0, 7)}</span> commit
                </a>
                {ref && (
                  <a href={ref.url} target="_blank" rel="noreferrer" className="dg-chip is-ref">
                    <span className="mono">#{ref.number}</span> {ref.kind === "pull-request" ? "pull request" : "issue"}
                  </a>
                )}
              </p>
            )}
            <div className="dg-actions">
              {verdict.state === "warned" ? (
                <>
                  <button type="button" className="btn btn-amber btn-sm" onClick={keep}>
                    Keep the line
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={deleteAnyway}>
                    Delete anyway
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-ghost btn-sm" onClick={undo}>
                  Undo
                </button>
              )}
              <ListenButton speech={speech} sentences={[`Line ${verdict.line.n}. ${title}`, body]} className="btn btn-ghost btn-sm" />
              {gone.size > 1 && (
                <button type="button" className="dg-reset" onClick={reset}>
                  Put every line back
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
