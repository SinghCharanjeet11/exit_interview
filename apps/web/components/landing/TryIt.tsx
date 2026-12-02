"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { answerFor, demo, monthYear, type DemoAnswer } from "@/lib/demo";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import ListenButton from "@/components/ListenButton";
import RichText from "@/components/RichText";
import { useSpeech } from "@/lib/use-speech";

const LINES = demo.answers.map((a) => a.line);
const MAX_CARDS = 6;

const NOISE_LABEL: Record<string, string> = {
  formatting: "only reformatted it",
  "whitespace-only": "only changed whitespace",
  merge: "a merge commit",
  "rename-or-move": "only moved the file",
  "dependency-bump": "a dependency bump",
  typo: "a typo fix",
};

/**
 * The rewind: every commit that touched the line, newest at the front, older ones receding
 * into the past. A scan steps back through them; commits that only reformatted the line fly
 * out of the way, and the one that really wrote it comes forward and lights up.
 */
function Rewind({ answer, code, reduced }: { answer: DemoAnswer; code: string; reduced: boolean }) {
  const history = answer.history.slice(0, MAX_CARDS);
  const found = history.findIndex((h) => !h.noise);
  const target = found === -1 ? history.length - 1 : found;

  const stage = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(reduced ? target : 0);
  const [done, setDone] = useState(reduced);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (reduced) return;
    setK(0);
    setDone(false);
    const timers: ReturnType<typeof setTimeout>[] = [];
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        for (let s = 1; s <= target; s++) timers.push(setTimeout(() => setK(s), 500 + s * 1100));
        timers.push(setTimeout(() => setDone(true), 500 + target * 1100 + 500));
      },
      { threshold: 0.45 },
    );
    if (stage.current) io.observe(stage.current);
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [target, reduced, run]);

  const skipped = history.slice(0, target).filter((h) => h.noise);
  const writer = found === -1 ? null : history[found]!;

  return (
    <div className="rewind" ref={stage}>
      <div className="rewind-head">
        <span>
          History of line {answer.line} · newest first
        </span>
        {!reduced && (
          <button type="button" className="rewind-replay" onClick={() => setRun((r) => r + 1)}>
            Replay
          </button>
        )}
      </div>

      <div className="rewind-query">
        <span className="rewind-no">{answer.line}</span>
        <code>{code}</code>
      </div>

      <div className="rewind-deck" aria-hidden>
        {history.map((h, i) => {
          const d = i - k;
          const gone = d < 0;
          const front = d === 0;
          const isWriter = done && front && !h.noise;
          const scanning = front && !done;
          const style = gone
            ? { transform: "translate3d(0, 30%, 260px)", opacity: 0 }
            : isWriter
              ? { transform: "translate3d(0, 6px, 70px)", opacity: 1 }
              : { transform: `translate3d(0, ${-d * 42}px, ${-d * 110}px)`, opacity: 1, filter: `brightness(${Math.max(0.3, 1 - d * 0.16)})` };
          return (
            <article
              key={h.sha}
              className={`rw-card${isWriter ? " is-writer" : ""}${scanning ? " is-scan" : ""}${h.noise ? " is-noise" : ""}`}
              style={{ ...style, zIndex: 50 - i }}
            >
              <p className="rw-meta">
                <code>{h.sha.slice(0, 7)}</code>
                <span>{monthYear(h.date)}</span>
                {isWriter && <b className="rw-badge rw-badge-writer">Wrote this line</b>}
                {scanning && h.noise && <b className="rw-badge rw-badge-skip">Skipping: {NOISE_LABEL[h.noiseReason ?? ""] ?? "noise"}</b>}
                {scanning && !h.noise && <b className="rw-badge rw-badge-check">Checking…</b>}
              </p>
              <p className="rw-subject">{h.subject}</p>
              <p className="rw-author">{h.author}</p>
            </article>
          );
        })}
      </div>

      <p className="rewind-foot" aria-live="polite">
        {done && writer ? (
          <>
            Found it: <b>{writer.subject}</b>, {writer.author}, {monthYear(writer.date)}.
            {skipped.length > 0 && (
              <>
                {" "}
                Skipped {skipped.length} newer {skipped.length === 1 ? "commit" : "commits"} that {skipped.length === 1 ? NOISE_LABEL[skipped[0]!.noiseReason ?? ""] ?? "was noise" : "only reformatted it"}.
              </>
            )}
          </>
        ) : (
          <>Rewinding through {answer.history.length} commits that touched this line…</>
        )}
      </p>
    </div>
  );
}

/** Pick a line: the history rewinds to the commit that really wrote it. */
export default function LineDemo() {
  const reduced = useReducedMotion();
  const [line, setLine] = useState(12);
  const speech = useSpeech(line);

  const answer = answerFor(line)!;
  const writer = answer.history.find((h) => !h.noise);
  const cited = new Set(answer.answer.sentences.flatMap((s) => s.cites));

  return (
    <section id="try" className="section" aria-labelledby="demo-h">
      <div className="section-head">
        <h2 id="demo-h">Now you try. Pick a line.</h2>
        <p className="lead">
          Real history from {demo.repo}. Exit Interview rewinds through every commit that touched the line, skips the ones that only reformatted it,
          and stops at the one that actually wrote it.
        </p>
      </div>

      <div className="demo">
        <div className="demo-stage">
          <Rewind key={line} answer={answer} code={demo.source[line - 1]?.trim() ?? ""} reduced={reduced} />
        </div>

        <div className="demo-side">
          <div className="demo-lines" role="group" aria-label="Pick a line">
            {LINES.map((n) => (
              <button key={n} type="button" aria-pressed={line === n} onClick={() => setLine(n)}>
                <span className="no">Line {n}</span>
                <code>{demo.source[n - 1]?.trim()}</code>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={line}
              className="demo-answer"
              aria-live="polite"
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="who">
                Written in {writer ? monthYear(writer.date) : "an unknown commit"}
                {writer ? ` by ${writer.author}` : ""}
              </p>
              <p className="commit">{writer?.subject ?? "No meaningful commit found"}</p>
              <ol className="answer-lines">
                {answer.answer.sentences.map((s, i) => (
                  <li key={i} className={speech.current === i ? "is-speaking" : undefined}>
                    <RichText text={s.text} />{" "}
                    {s.cites.map((c) => {
                      const e = answer.evidence.find((x) => x.id === c);
                      return (
                        <a key={c} className={`cite${speech.current === i ? " is-lit" : ""}`} href={e?.url} target="_blank" rel="noreferrer">
                          {c}
                        </a>
                      );
                    })}
                  </li>
                ))}
              </ol>
              <div className="demo-foot">
                <p className="note">{cited.size} sources, quoted from public history. Every sentence links to its source.</p>
                <ListenButton speech={speech} sentences={answer.answer.sentences.map((s) => s.text)} className="btn btn-ghost btn-sm" />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
