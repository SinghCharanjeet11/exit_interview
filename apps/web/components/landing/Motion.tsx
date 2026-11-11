"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Page-wide scroll choreography. Everything here is enhancement: without scripts, or
 * with reduced motion, the page is complete and still.
 */
export default function Motion() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // 1. Headlines rise word by word out of a mask.
      document.querySelectorAll<HTMLElement>("[data-split]").forEach((el) => {
        if (!el.dataset.splitDone) {
          const words = (el.textContent ?? "").trim().split(/\s+/);
          el.setAttribute("aria-label", words.join(" "));
          el.innerHTML = words.map((w) => `<span class="mask" aria-hidden="true"><span class="word">${w}</span></span>`).join(" ");
          el.dataset.splitDone = "1";
        }
        gsap.from(el.querySelectorAll(".word"), {
          yPercent: 115,
          rotateX: -60,
          transformOrigin: "50% 100%",
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.07,
          scrollTrigger: { trigger: el, start: "top 85%" },
        });
      });

      // 2. Generic rise for marked blocks.
      gsap.utils.toArray<HTMLElement>(".reveal:not(.cell):not(.exchange):not(.tile)").forEach((el) => {
        gsap.from(el, { y: 40, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } });
      });

      // 3. Feature cells flip up out of depth, then tilt towards the pointer.
      gsap.from(".cell", {
        y: 120,
        rotateX: 38,
        opacity: 0,
        transformPerspective: 1100,
        transformOrigin: "50% 100%",
        duration: 1.2,
        ease: "expo.out",
        stagger: { each: 0.09, from: "start" },
        scrollTrigger: { trigger: ".cells", start: "top 80%" },
      });

      // 4. Call-and-response panels swing in from the left like pages turning.
      gsap.utils.toArray<HTMLElement>(".exchange").forEach((el) => {
        gsap.from(el.children, {
          x: -90,
          rotateY: 28,
          opacity: 0,
          transformPerspective: 1000,
          transformOrigin: "0% 50%",
          duration: 1,
          ease: "power4.out",
          stagger: 0.12,
          scrollTrigger: { trigger: el, start: "top 80%" },
        });
      });

      // 5. The archival photograph: slow parallax and a lift into depth.
      gsap.fromTo(
        ".rest img",
        { yPercent: -8, scale: 1.18 },
        { yPercent: 8, scale: 1.02, ease: "none", scrollTrigger: { trigger: ".rest", start: "top bottom", end: "bottom top", scrub: true } },
      );

      // 6. Questions tumble in.
      gsap.from(".faq-list .tile", {
        rotateX: -70,
        y: 30,
        opacity: 0,
        transformPerspective: 900,
        transformOrigin: "50% 0%",
        duration: 0.9,
        ease: "back.out(1.4)",
        stagger: 0.06,
        scrollTrigger: { trigger: ".faq-list", start: "top 82%" },
      });

      // 7. The summon field opens like an iris.
      gsap.fromTo(
        ".cta",
        { clipPath: "circle(12% at 70% 55%)" },
        { clipPath: "circle(150% at 70% 55%)", ease: "none", scrollTrigger: { trigger: ".cta", start: "top 95%", end: "top 25%", scrub: true } },
      );
      gsap.from(".cta .dialog", {
        z: -400,
        rotateY: -25,
        rotateX: 10,
        opacity: 0,
        transformPerspective: 1400,
        duration: 1.3,
        ease: "expo.out",
        scrollTrigger: { trigger: ".cta", start: "top 45%" },
      });

      // 8. The footer board assembles.
      gsap.from(".tile-board .ft", {
        y: 80,
        rotateX: 25,
        opacity: 0,
        transformPerspective: 1000,
        duration: 1,
        ease: "expo.out",
        stagger: 0.06,
        scrollTrigger: { trigger: ".tile-board", start: "top 90%" },
      });
    });

    // Pointer tilt on cards and fragments (fine pointers only).
    const tiltEls = gsap.utils.toArray<HTMLElement>(".cell, .ex-response, .dialog, .tile-board .ft-pic");
    const cleanups: (() => void)[] = [];
    if (window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
      tiltEls.forEach((el) => {
        const rx = gsap.quickTo(el, "rotateX", { duration: 0.5, ease: "power3.out" });
        const ry = gsap.quickTo(el, "rotateY", { duration: 0.5, ease: "power3.out" });
        gsap.set(el, { transformPerspective: 900 });
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 9);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 7);
        };
        const leave = () => {
          rx(0);
          ry(0);
        };
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        cleanups.push(() => {
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
        });
      });
    }

    // Images and fonts change layout after load.
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh).catch(() => undefined);

    return () => {
      mm.revert();
      cleanups.forEach((c) => c());
      window.removeEventListener("load", refresh);
    };
  }, []);
  return null;
}
