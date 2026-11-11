"use client";

import { useEffect } from "react";

/**
 * Adds `is-in` to every `.reveal` element as it enters the viewport, once.
 * Content is only hidden when <html> has the `js` class, so nothing stays
 * invisible if scripts fail.
 */
export default function Reveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        // Elements entering together are staggered by 70ms each.
        entries
          .filter((e) => e.isIntersecting)
          .forEach((e, i) => {
            (e.target as HTMLElement).style.transitionDelay = `${i * 70}ms`;
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}
