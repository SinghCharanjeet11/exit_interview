"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { useMemo } from "react";
import { demo, KIND_LABEL, seanceFor, shortDate } from "@/lib/demo";
import { useCompact, usePinned } from "@/lib/use-pinned";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import type { TrailCard } from "@/components/three/TrailScene";

const TrailScene = dynamic(() => import("@/components/three/TrailScene"), { ssr: false });

const LINE = 12;

function firstSentence(text: string, title?: string) {
  const body = text
    .replace(title?.replace(/^(PR|Issue) #\d+: /, "") ?? "", "")
    .replace(/[#*`>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return body.length > 200 ? `${body.slice(0, 199)}…` : body;
}

export default function EvidenceTrail() {
  const reduced = useReducedMotion();
  const compact = useCompact();
  const seance = seanceFor(LINE)!;

  const cards = useMemo<TrailCard[]>(() => {
    const cited = new Set(seance.answer.sentences.flatMap((s) => s.cites));
    const items = seance.evidence
      .filter((e) => cited.has(e.id))
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((e) => ({
        id: e.id,
        kind: KIND_LABEL[e.kind],
        who: e.author,
        when: shortDate(e.date),
        title: e.title ?? e.text.split("\n")[0]!,
        quote: firstSentence(e.text, e.title) || "No description was written.",
      }));
    items.push({
      id: "L12",
      kind: "The line today",
      who: demo.repo,
      when: demo.file,
      title: demo.source[LINE - 1]!.trim(),
      quote: "Every card before this one is why this line reads the way it does.",
      final: true,
    } as TrailCard);
    return items;
  }, [seance]);

  const { ref, progress, active, mounted, step } = usePinned<HTMLElement>(cards.length);
  const card = cards[step]!;

  return (
    <section ref={ref} className="trail3d" style={{ ["--steps" as string]: cards.length }} aria-labelledby="trail-h">
      <div className="trail3d-stage">
        <div className="trail3d-canvas" aria-hidden>
          {mounted && <TrailScene cards={cards} progress={progress} active={active} reduced={reduced} compact={compact} />}
        </div>
        <div className="trail3d-copy">
          <h2 id="trail-h" className="h-section">
            Follow the thread
          </h2>
          <p className="trail3d-lead">
            Why does <code>{demo.source[LINE - 1]!.trim()}</code> default to 204? Scroll, and the planchette walks the real history of line {LINE}, from the
            first bug report to the commit that settled it.
          </p>
        </div>
        <div className="trail3d-caption" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div
              key={card.id}
              initial={reduced ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -16 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="trail3d-meta">
                <span className="cite cite-static">{card.id}</span> {card.kind} · {card.who} · {card.when}
              </p>
              <p className="trail3d-title">{card.title}</p>
            </motion.div>
          </AnimatePresence>
          <div className="trail3d-progress" aria-hidden>
            {cards.map((c, i) => (
              <span key={c.id} className={i <= step ? "is-on" : undefined} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
