"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/** Scroll choreography. Without scripts or with reduced motion the page is complete and still. */
export default function Motion() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // section headlines rise from below
      gsap.utils.toArray<HTMLElement>(".split").forEach((el) => {
        gsap.from(el, {
          y: 60,
          opacity: 0,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 85%" },
        });
      });

      // the two films come up out of the page toward you as they scroll in
      gsap.utils.toArray<HTMLElement>(".tilt-in").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 90, scale: 0.86, opacity: 0.4 },
          { y: 0, scale: 1, opacity: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 98%", end: "top 50%", scrub: 0.6 } },
        );
      });

      // stats and pictures pop forward with a small bounce
      gsap.utils.toArray<HTMLElement>(".stat, .pop-in").forEach((el) => {
        gsap.from(el, { scale: 0.6, y: 30, opacity: 0, duration: 0.9, ease: "back.out(2.2)", scrollTrigger: { trigger: el, start: "top 88%" } });
      });

      // sentences and roster rows slide in, one after another
      gsap.utils.toArray<HTMLElement>(".sentences, .roster").forEach((group) => {
        gsap.from(group.querySelectorAll(".slide-in"), {
          x: 80,
          opacity: 0,
          duration: 0.7,
          ease: "power3.out",
          stagger: 0.12,
          scrollTrigger: { trigger: group, start: "top 80%" },
        });
      });
      // the removed sentence gets stamped
      gsap.from(".stamp", { scale: 2.6, opacity: 0, duration: 0.6, ease: "back.out(2)", delay: 0.4, scrollTrigger: { trigger: ".sentences", start: "top 70%" } });

      // city blocks grow out of the ground
      gsap.from(".bldg", { scale: 0, duration: 0.8, ease: "back.out(1.8)", stagger: 0.05, clearProps: "transform,translate,scale,rotate", scrollTrigger: { trigger: ".city", start: "top 75%" } });

      // the Kiro window rises out of the page
      gsap.fromTo(
        ".swing-in",
        { y: 100, scale: 0.88, opacity: 0.2 },
        { y: 0, scale: 1, opacity: 1, ease: "none", scrollTrigger: { trigger: ".swing-in", start: "top 95%", end: "top 40%", scrub: 0.6 } },
      );

      // the six cards rise in, then each glass icon comes out of its card
      const parts = gsap.utils.toArray<HTMLElement>(".part");
      gsap.from(parts, { y: 70, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.08, clearProps: "transform,translate,scale,rotate,opacity", scrollTrigger: { trigger: ".parts", start: "top 82%" } });
      gsap.from(
        parts.map((p) => p.querySelector("img")),
        { scale: 0.55, y: 40, opacity: 0, duration: 0.9, ease: "back.out(1.9)", stagger: 0.08, delay: 0.25, clearProps: "transform,translate,scale,rotate,opacity", scrollTrigger: { trigger: ".parts", start: "top 82%" } },
      );

      // marquee bands lean with scroll speed
      const bands = gsap.utils.toArray<HTMLElement>(".band");
      ScrollTrigger.create({
        onUpdate: (self) => {
          const skew = gsap.utils.clamp(-8, 8, self.getVelocity() / -300);
          bands.forEach((b) => gsap.to(b, { skewX: skew, duration: 0.4, ease: "power3.out", overwrite: true }));
        },
      });

      // CTA lands with a thud
      gsap.from(".cta", { y: 120, scale: 0.94, duration: 1, ease: "back.out(1.4)", scrollTrigger: { trigger: ".cta", start: "top 90%" } });
    });

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh).catch(() => undefined);
    return () => {
      mm.revert();
      window.removeEventListener("load", refresh);
    };
  }, []);
  return null;
}
