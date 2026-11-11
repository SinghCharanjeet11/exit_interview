"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Fragment, useCallback, useLayoutEffect, useRef, useState } from "react";
import { demo, KIND_LABEL, monthYear, seanceFor, shortDate, type DemoSeance } from "@/lib/demo";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const Planchette = dynamic(() => import("@/components/three/Planchette"), { ssr: false });

const FIRST = 1;
const LAST = 34;
const RECORDED = new Set(demo.seances.map((s) => s.line));

export function AnswerCard({ seance, compact = false }: { seance: DemoSeance; compact?: boolean }) {
  const cited = new Set(seance.answer.sentences.flatMap((s) => s.cites));
  const sources = seance.evidence.filter((e) => cited.has(e.id));
  return (
    <div className="answer" role="region" aria-label={`Answer for line ${seance.line}`}>
      <p className="answer-who">
        The ghost of <strong>{seance.ghost?.name ?? "an unknown contributor"}</strong>
        {seance.ghost && <span> · last seen {monthYear(seance.ghost.lastSeen)}</span>}
      </p>
      {seance.answer.silent ? (
        <p className="answer-silent">The spirits are silent. No commit, review or issue explains this line.</p>
      ) : (
        <ol className="answer-lines">
          {seance.answer.sentences.map((s, i) => (
            <li key={i}>
              {s.text}{" "}
              {s.cites.map((c) => {
                const e = seance.evidence.find((x) => x.id === c);
                return (
                  <a key={c} className="cite" href={e?.url} target="_blank" rel="noreferrer" title={e?.title ?? e?.url}>
                    {c}
                  </a>
                );
              })}
            </li>
          ))}
        </ol>
      )}
      {!compact && (
        <ul className="answer-sources">
          {sources.map((e) => (
            <li key={e.id}>
              <span className="cite cite-static">{e.id}</span>
              <a href={e.url} target="_blank" rel="noreferrer">
                {KIND_LABEL[e.kind]} by {e.author}
              </a>
              <span className="answer-date">{shortDate(e.date)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="answer-note">
        {seance.mode === "model"
          ? "AI summary of public history. Every sentence is checked against its source."
          : "Quoted from public history, no model involved. Every sentence links to its source."}
      </p>
    </div>
  );
}

export default function SeanceFragment() {
  const [selected, setSelected] = useState(6);
  const [targetY, setTargetY] = useState(0);
  const codeRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef(new Map<number, HTMLButtonElement>());
  const reduced = useReducedMotion();

  const measure = useCallback(() => {
    const el = lineRefs.current.get(selected);
    if (el) setTargetY(el.offsetTop + el.offsetHeight / 2);
  }, [selected]);

  useLayoutEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const seance = seanceFor(selected);
  const lines = demo.source.slice(FIRST - 1, LAST);

  return (
    <div className="frag" data-ui>
      <div className="frag-bar">
        <span className="frag-path">
          {demo.repo} <span className="frag-dim">/</span> {demo.file}
        </span>
        <span className="frag-hint">Marked lines remember why. Pick one.</span>
      </div>
      <div className="code" ref={codeRef} role="listbox" aria-label={`${demo.file}, lines ${FIRST} to ${LAST}`}>
        {lines.map((text, i) => {
          const n = FIRST + i;
          const recorded = RECORDED.has(n);
          const active = n === selected;
          const s = recorded ? seanceFor(n) : null;
          return (
            <Fragment key={n}>
              <button
                type="button"
                role="option"
                aria-selected={active}
                ref={(el) => {
                  if (el) lineRefs.current.set(n, el);
                  else lineRefs.current.delete(n);
                }}
                className={`ln${active ? " is-active" : ""}${recorded ? " is-recorded" : ""}`}
                onClick={() => setSelected(n)}
              >
                <span className="ln-blame">{s?.ghost ? `${s.ghost.name.split(" ")[0]} · ${new Date(s.ghost.lastSeen).getUTCFullYear()}` : ""}</span>
                <span className="ln-no">{n}</span>
                <code className="ln-code">{text || " "}</code>
              </button>
              {active && (
                <div className="ln-card">
                  {seance ? (
                    <AnswerCard seance={seance} />
                  ) : (
                    <div className="answer">
                      <p className="answer-who">Nobody has asked about line {n} yet.</p>
                      <p className="answer-silent">This page recorded three séances from this file. The app can ask about any line.</p>
                      <Link className="answer-link" href={`/seance?repo=${demo.repo}&file=${demo.file}&line=${n}`}>
                        Ask about line {n}
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </Fragment>
          );
        })}
        {targetY > 0 && <Planchette x={44} y={targetY} reduced={reduced} />}
      </div>
    </div>
  );
}
