"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * Progress (0..1) of scrolling through a tall section whose inner stage is sticky.
 * Also reports whether the section is near the viewport, so its WebGL loop can pause.
 */
export function usePinned<T extends HTMLElement>(steps = 1) {
  const ref = useRef<T>(null);
  const progress = useRef(0);
  const [active, setActive] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        const on = Boolean(e?.isIntersecting);
        setActive(on);
        if (on) setMounted(true);
      },
      { rootMargin: "600px" },
    );
    io.observe(el);
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
      progress.current = p;
      el.style.setProperty("--p", p.toFixed(4));
      setStep(Math.min(steps - 1, Math.floor(p * steps)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [steps]);

  return { ref, progress, active, mounted, step };
}

export function useCompact() {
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
