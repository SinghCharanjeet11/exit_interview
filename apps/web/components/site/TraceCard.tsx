"use client";

import { useEffect, useState } from "react";
import { answerFor, demo, monthYear } from "@/lib/demo";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const LINE = 12;

/** A real trace, typed out line by line: what Exit Interview did to answer one question. */
export default function TraceCard() {
  const reduced = useReducedMotion();
  const a = answerFor(LINE)!;
  const writer = a.history.find((h) => !h.noise)!;
  const before = a.history.slice(0, a.history.indexOf(writer));
  const skipped = before.filter((h) => h.noise);
  const cited = a.evidence.filter((e) => a.answer.sentences.some((s) => s.cites.includes(e.id)));
  const label = (e: (typeof cited)[number]) => {
    const n = e.url.match(/\/(?:pull|issues)\/(\d+)/)?.[1];
    if (e.kind === "pull-request") return "PR #" + n;
    if (e.kind === "issue") return "issue #" + n;
    if (e.kind === "commit") return "commit " + e.url.split("/").pop()!.slice(0, 7);
    return n ? "a comment on #" + n : "a comment";
  };
  const refs = [...new Set(cited.map(label))];

  const steps: { k: string; text: React.ReactNode }[] = [
    { k: "trace", text: <>traced {a.history.length} commits that touched it</> },
    ...skipped.map((h) => ({ k: h.sha, text: <><span className="tc-dim">skipped {h.sha.slice(0, 7)}</span> · only reformatted it</> })),
    {
      k: "found",
      text: (
        <>
          written in <b className="tc-green">{writer.sha.slice(0, 7)}</b> by {writer.author}, {monthYear(writer.date)}
        </>
      ),
    },
    { k: "cite", text: <>answered from {cited.length} sources: {refs.join(", ")}</> },
  ];

  const [shown, setShown] = useState(reduced ? steps.length : 0);
  useEffect(() => {
    if (reduced) {
      setShown(steps.length);
      return;
    }
    const timers = steps.map((_, i) => setTimeout(() => setShown(i + 1), 1300 + i * 750));
    return () => timers.forEach(clearTimeout);
  }, [reduced, steps.length]);

  return (
    <figure className="trace-card glass rise" style={{ animationDelay: "0.25s" }} aria-label={`Example: why line ${LINE} of ${demo.file} exists`}>
      <div className="tc-bar">
        <span className="tc-dots" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <span>{demo.repo}</span>
      </div>
      <p className="tc-q">
        <span className="tc-prompt">why</span> {demo.file}:{LINE}
      </p>
      <p className="tc-code">
        <span>{LINE}</span>
        {demo.source[LINE - 1]?.trim()}
      </p>
      <ol className="tc-steps">
        {steps.map((s, i) => (
          <li key={s.k} className={i < shown ? "is-in" : undefined}>
            <span className="tc-arrow" aria-hidden>
              ↳
            </span>
            <span>{s.text}</span>
          </li>
        ))}
      </ol>
      <span className={`tc-caret${shown >= steps.length ? " is-done" : ""}`} aria-hidden />
    </figure>
  );
}
