"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { demo, seanceFor } from "@/lib/demo";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { AnswerCard } from "./SeanceFragment";

const SeanceScene = dynamic(() => import("@/components/three/SeanceScene"), { ssr: false });

const FIRST = 1;
const LAST = 34;

function useCompact() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(max-width: 860px), (pointer: coarse)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(max-width: 860px), (pointer: coarse)").matches,
    () => false,
  );
}

export default function Hero3D() {
  const reduced = useReducedMotion();
  const compact = useCompact();
  const [selected, setSelected] = useState(6);
  const [hover, setHover] = useState<number | null>(null);
  const [active, setActive] = useState(true);
  const section = useRef<HTMLElement>(null);
  const scroll = useRef(0);
  const lines = useMemo(() => demo.source.slice(FIRST - 1, LAST), []);
  const recorded = useMemo(() => new Set(demo.seances.map((s) => s.line)), []);
  const seance = seanceFor(selected);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(Boolean(e?.isIntersecting)), { rootMargin: "100px" });
    io.observe(el);
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      scroll.current = Math.min(1, Math.max(0, -r.top / r.height));
      el.style.setProperty("--hero-p", String(scroll.current));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section ref={section} className="hero3d" aria-labelledby="hero-h">
      <div className="hero3d-canvas" aria-label={`A séance table: ${demo.file} from ${demo.repo} laid out as a board. Select a line to ask about it.`} role="img">
        <SeanceScene
          title={`${demo.repo} · ${demo.file}`}
          lines={lines}
          first={FIRST}
          recorded={recorded}
          selected={selected}
          hover={hover}
          onSelect={setSelected}
          onHover={setHover}
          scroll={scroll}
          active={active}
          reduced={reduced}
          compact={compact}
        />
      </div>

      <div className="hero3d-copy">
        <h1 id="hero-h" className="h-hero hero-rise" style={{ animationDelay: "0.15s" }}>
          Ask the ghost who wrote it
        </h1>
        <p className="hero-lead hero-rise" style={{ animationDelay: "0.3s" }}>
          Exit Interview reads the commits, pull requests, reviews and issues behind any line of code and tells you why it exists. Every sentence links to
          its source.
        </p>
        <div className="hero3d-actions hero-rise" style={{ animationDelay: "0.45s" }}>
          <Link href="/seance" className="btn">
            Hold a séance
          </Link>
          <span className="hero3d-try">Or touch a marked line on the board:</span>
          <div className="hero3d-lines" role="group" aria-label="Recorded lines">
            {demo.seances.map((s) => (
              <button key={s.line} type="button" aria-pressed={selected === s.line} onClick={() => setSelected(s.line)}>
                <span>Line {s.line}</span>
                <code>{demo.source[s.line - 1]?.trim()}</code>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="hero3d-answer" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.div
            key={selected}
            initial={reduced ? false : { opacity: 0, y: 30, rotateY: -18, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, rotateY: 0, filter: "blur(0px)" }}
            exit={reduced ? undefined : { opacity: 0, y: -20, rotateY: 12, filter: "blur(6px)" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformPerspective: 1000 }}
          >
            {seance ? (
              <AnswerCard seance={seance} />
            ) : (
              <div className="answer" data-ui>
                <p className="answer-who">Nobody has asked about line {selected} yet.</p>
                <p className="answer-silent">This page recorded three séances from this file. The app can ask about any line.</p>
                <Link className="answer-link" href={`/seance?repo=${demo.repo}&file=${demo.file}&line=${selected}`}>
                  Ask about line {selected}
                </Link>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <p className="hero3d-scroll" aria-hidden>
        Scroll to follow the evidence
      </p>
    </section>
  );
}
