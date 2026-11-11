"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { answerFor, demo, monthYear } from "@/lib/demo";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const StrataScene = dynamic(() => import("@/components/three/StrataScene"), { ssr: false });

const LINES = demo.answers.map((a) => a.line);

function stripQuote(text: string) {
  return text.length > 150 ? `${text.slice(0, 149)}…` : text;
}

export default function Hero() {
  const reduced = useReducedMotion();
  const [line, setLine] = useState(12);
  const [picked, setPicked] = useState<number | null>(null);
  const wrap = useRef<HTMLDivElement>(null);

  const answer = answerFor(line)!;
  const writer = answer.history.find((h) => !h.noise);
  const bornIndex = useMemo(() => demo.versions.findIndex((v) => v.sha === writer?.sha), [writer]);
  const best = answer.answer.sentences.find((s) => /reported|wrote in the discussion|asked in review/.test(s.text)) ?? answer.answer.sentences[0];
  const pickedVersion = picked !== null && picked !== bornIndex ? demo.versions[picked] : null;

  return (
    <section
      className="hero"
      aria-labelledby="hero-h"
      onPointerMove={(e) => {
        if (reduced || !wrap.current) return;
        const r = wrap.current.getBoundingClientRect();
        wrap.current.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        wrap.current.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      }}
    >
      <div className="hero-copy">
        <h1 id="hero-h" className="d1 rise">
          Know why <span className="hl hl-butter">every line</span> of code <span className="hl hl-orange">exists.</span>
        </h1>
        <p className="lead rise" style={{ animationDelay: "0.12s" }}>
          Exit Interview reads the commits, pull requests, reviews and issues behind a line and explains it, with a source for every sentence.
        </p>
        <div className="hero-actions rise" style={{ animationDelay: "0.22s" }}>
          <Link href="/app" className="btn">
            Try it on a repository
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
              <path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <a href="#how" className="btn btn-ghost">
            See how it works
          </a>
        </div>
        <div className="proof rise" style={{ animationDelay: "0.32s" }}>
          <span className="chip">Any public GitHub repo</span>
          <span className="chip">Runs inside Kiro over MCP</span>
          <span className="chip">45 tests · 6 property suites</span>
        </div>
      </div>

      <div className="stage-wrap rise" ref={wrap} style={{ animationDelay: "0.1s" }}>
        <div className="stage">
          <div className="stage-canvas" role="img" aria-label={`${demo.versions.length} versions of ${demo.file} from ${demo.repo}, stacked oldest at the bottom.`}>
            <StrataScene versions={demo.versions} line={line} bornIndex={bornIndex} onPick={setPicked} reduced={reduced} />
          </div>
          <div className="stage-top">
            <span>
              {demo.repo}/{demo.file}
            </span>
            <span>
              {demo.versions.length} versions · {new Date(demo.versions[0]!.date).getUTCFullYear()}–{new Date(demo.versions.at(-1)!.date).getUTCFullYear()}
            </span>
          </div>
          <div className="stage-lines" role="group" aria-label="Pick a line">
            {LINES.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={line === n}
                onClick={() => {
                  setLine(n);
                  setPicked(null);
                }}
              >
                Line {n} <code>{demo.source[n - 1]?.trim()}</code>
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={pickedVersion ? `v${picked}` : `l${line}`}
            className="bubble"
            aria-live="polite"
            initial={reduced ? false : { opacity: 0, y: 16, scale: 0.92, rotate: -3 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -10, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
          >
            {pickedVersion ? (
              <>
                <span className="bubble-who">
                  Layer {picked! + 1} of {demo.versions.length} · {monthYear(pickedVersion.date)}
                </span>
                <span className="bubble-commit">{pickedVersion.subject}</span>
                <span className="bubble-why">Committed by {pickedVersion.author}.</span>
              </>
            ) : (
              <>
                <span className="bubble-who">
                  Line {line} was written in {writer ? monthYear(writer.date) : "an unknown commit"}
                </span>
                <span className="bubble-commit">{writer?.subject ?? "No meaningful commit found"}</span>
                {best && (
                  <span className="bubble-why">
                    {stripQuote(best.text)}
                    {best.cites.map((c) => {
                      const e = answer.evidence.find((x) => x.id === c);
                      return (
                        <a key={c} className="cite" href={e?.url} target="_blank" rel="noreferrer">
                          {c}
                        </a>
                      );
                    })}
                  </span>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="sticker sticker-1 parallax" style={{ ["--d" as string]: 26 }} aria-hidden>
          <img src="/media/icon-layers.jpg" alt="" width={1024} height={1024} />
        </div>
        <div className="sticker sticker-2 parallax" style={{ ["--d" as string]: -20 }} aria-hidden>
          <img src="/media/icon-branch.jpg" alt="" width={1024} height={1024} />
        </div>
      </div>
    </section>
  );
}
