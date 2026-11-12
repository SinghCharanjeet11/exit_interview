"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { answerFor, demo, monthYear } from "@/lib/demo";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const StrataScene = dynamic(() => import("@/components/three/StrataScene"), { ssr: false });

const LINES = demo.answers.map((a) => a.line);

/** Pick a line: the 3D stack of real file versions pulls out the one that wrote it. */
export default function LineDemo() {
  const reduced = useReducedMotion();
  const [line, setLine] = useState(12);
  const [picked, setPicked] = useState<number | null>(null);

  const answer = answerFor(line)!;
  const writer = answer.history.find((h) => !h.noise);
  const bornIndex = useMemo(() => demo.versions.findIndex((v) => v.sha === writer?.sha), [writer]);
  const cited = new Set(answer.answer.sentences.flatMap((s) => s.cites));
  const sentences = answer.answer.sentences;
  const pickedVersion = picked !== null && picked !== bornIndex ? demo.versions[picked] : null;

  return (
    <section id="demo" className="section" aria-labelledby="demo-h">
      <div className="section-head">
        <h2 id="demo-h" className="d2 split">
          Pick a line. <em>Watch it find the commit that wrote it.</em>
        </h2>
        <p className="lead">
          These are the last {demo.versions.length} versions of {demo.file} in {demo.repo}, oldest at the bottom. Choose a line and the version that
          introduced it slides out. Click any layer to see its commit.
        </p>
      </div>

      <div className="demo">
        <div className="demo-stage">
          <div className="demo-canvas" role="img" aria-label={`${demo.versions.length} versions of ${demo.file}, stacked oldest at the bottom.`}>
            <StrataScene versions={demo.versions} line={line} bornIndex={bornIndex} onPick={setPicked} reduced={reduced} />
          </div>
          <p className="demo-top">
            <span>
              {demo.repo}/{demo.file}
            </span>
            <span>
              {new Date(demo.versions[0]!.date).getUTCFullYear()}–{new Date(demo.versions.at(-1)!.date).getUTCFullYear()}
            </span>
          </p>
        </div>

        <div className="demo-side">
          <div className="demo-lines" role="group" aria-label="Pick a line">
            {LINES.map((n) => (
              <button
                key={n}
                type="button"
                className="glass"
                aria-pressed={line === n}
                onClick={() => {
                  setLine(n);
                  setPicked(null);
                }}
              >
                <span className="no">Line {n}</span>
                <code>{demo.source[n - 1]?.trim()}</code>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={pickedVersion ? `v${picked}` : `l${line}`}
              className="demo-answer glass"
              aria-live="polite"
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              {pickedVersion ? (
                <>
                  <p className="who">
                    Layer {picked! + 1} of {demo.versions.length} · {monthYear(pickedVersion.date)}
                  </p>
                  <p className="commit">{pickedVersion.subject}</p>
                  <p className="why">Committed by {pickedVersion.author}.</p>
                </>
              ) : (
                <>
                  <p className="who">
                    Written in {writer ? monthYear(writer.date) : "an unknown commit"}
                    {writer ? ` by ${writer.author}` : ""}
                  </p>
                  <p className="commit">{writer?.subject ?? "No meaningful commit found"}</p>
                  <ol className="answer-lines">
                    {sentences.map((s, i) => (
                      <li key={i}>
                        {s.text}{" "}
                        {s.cites.map((c) => {
                          const e = answer.evidence.find((x) => x.id === c);
                          return (
                            <a key={c} className="cite" href={e?.url} target="_blank" rel="noreferrer">
                              {c}
                            </a>
                          );
                        })}
                      </li>
                    ))}
                  </ol>
                  <p className="note">
                    {cited.size} sources, quoted from public history. Every sentence links to its source.
                  </p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
