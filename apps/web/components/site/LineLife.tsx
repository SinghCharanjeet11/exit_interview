"use client";

import { useEffect, useRef, useState } from "react";
import { answerFor, demo, monthYear } from "@/lib/demo";

const LINE = 12;

const NOISE: Record<string, string> = {
  formatting: "only reformatted it",
  "whitespace-only": "only changed whitespace",
  merge: "merge commit",
  "rename-or-move": "only moved the file",
  "dependency-bump": "dependency bump",
  typo: "typo fix",
};

/** The life of one line: every commit that touched it, oldest to newest, the one that wrote it lit. */
export default function LineLife() {
  const a = answerFor(LINE)!;
  const commits = [...a.history].reverse();
  const writer = a.history.find((h) => !h.noise);
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const first = new Date(commits[0]!.date).getUTCFullYear();
  const last = new Date(commits.at(-1)!.date).getUTCFullYear();

  return (
    <section ref={ref} className={`life${inView ? " is-in" : ""}`} aria-labelledby="life-h">
      <div className="life-head">
        <div>
          <p className="life-kicker">
            {demo.repo} · {demo.file}
          </p>
          <h2 id="life-h" className="life-title">
            The life of line {LINE}, {first}–{last}
          </h2>
        </div>
        <p className="life-code">
          <span>{LINE}</span>
          {demo.source[LINE - 1]?.trim()}
        </p>
      </div>

      <div className="life-scroll">
        <ol className="life-track" style={{ ["--n" as string]: commits.length }}>
          {commits.map((h, i) => {
            const isWriter = h.sha === writer?.sha;
            return (
              <li
                key={h.sha}
                className={`life-stop${h.noise ? " is-noise" : ""}${isWriter ? " is-writer" : ""}`}
                style={{ ["--i" as string]: i }}
                tabIndex={0}
                aria-label={`${monthYear(h.date)}, ${h.sha.slice(0, 7)} by ${h.author}: ${h.subject}${h.noise ? ` (skipped, ${NOISE[h.noiseReason ?? ""] ?? "noise"})` : ""}${isWriter ? " (wrote this line)" : ""}`}
              >
                <span className="life-tip" aria-hidden>
                  {isWriter && <b>Wrote this line</b>}
                  {h.noise && <b className="life-skip">Skipped: {NOISE[h.noiseReason ?? ""] ?? "noise"}</b>}
                  <span className="life-subject">{h.subject}</span>
                  <span className="life-by">{h.author}</span>
                </span>
                <span className="life-dot" aria-hidden />
                <span className="life-date" aria-hidden>
                  {monthYear(h.date)}
                </span>
                <code className="life-sha" aria-hidden>
                  {h.sha.slice(0, 7)}
                </code>
              </li>
            );
          })}
        </ol>
      </div>

      <p className="life-legend" aria-hidden>
        <span>
          <i className="k-writer" /> wrote the line as it is today
        </span>
        <span>
          <i className="k-change" /> earlier changes
        </span>
        <span>
          <i className="k-noise" /> only reformatted it, skipped
        </span>
      </p>
    </section>
  );
}
