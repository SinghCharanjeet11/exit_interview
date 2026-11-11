"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { demo } from "@/lib/demo";
import { useCompact, usePinned } from "@/lib/use-pinned";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import type { Grave } from "@/components/three/GraveyardScene";

const GraveyardScene = dynamic(() => import("@/components/three/GraveyardScene"), { ssr: false });

export default function Graveyard() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const compact = useCompact();
  const { ref, progress, active, mounted } = usePinned<HTMLElement>();
  const [hovered, setHovered] = useState<number | null>(null);

  const graves = useMemo<Grave[]>(
    () =>
      demo.hauntedFiles.map((f) => ({
        file: f.file,
        departedShare: f.departedShare,
        busFactor: f.busFactor,
        author: f.authors[0]?.name ?? "unknown",
      })),
    [],
  );
  const h = hovered === null ? null : demo.hauntedFiles[hovered];

  return (
    <section ref={ref} id="graveyard" className="grave3d" aria-labelledby="grave-h">
      <div className="grave3d-stage">
        <div className="grave3d-canvas" aria-hidden>
          {mounted && (
          <GraveyardScene
            graves={graves}
            progress={progress}
            hovered={hovered}
            onHover={setHovered}
            onOpen={(file) => router.push(`/seance?repo=${demo.repo}&file=${encodeURIComponent(file)}`)}
            active={active}
            reduced={reduced}
            compact={compact}
          />
          )}
        </div>
        <div className="grave3d-copy">
          <h2 id="grave-h" className="h-section">
            The haunted files
          </h2>
          <p>
            Every stone is a real file in {demo.repo}. Its height grows with the share written by people who have left. Hover a stone to read its keepers;
            click to hold a séance on it.
          </p>
        </div>
        <AnimatePresence>
          {h && (
            <motion.div
              className="grave3d-tip"
              data-ui
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.25 }}
            >
              <p className="grave3d-file">{h.file}</p>
              <p>
                {Math.round(h.departedShare * 100)}% written by departed contributors · bus factor {h.busFactor}
              </p>
              <ul>
                {h.authors.slice(0, 3).map((a) => (
                  <li key={a.name}>
                    {a.name} <span>{Math.round(a.share * 100)}%</span> {a.departed && <span className="chip chip-gone">Departed</span>}
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
        <ul className="sr-only">
          {demo.hauntedFiles.map((f) => (
            <li key={f.file}>
              {f.file}: {Math.round(f.departedShare * 100)}% written by departed contributors, bus factor {f.busFactor}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
