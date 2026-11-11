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
      // section headlines punch up from below with a little 3D tip
      gsap.utils.toArray<HTMLElement>(".split").forEach((el) => {
        gsap.from(el, {
          y: 70,
          rotateX: -45,
          opacity: 0,
          transformPerspective: 900,
          transformOrigin: "50% 100%",
          duration: 1,
          ease: "back.out(1.6)",
          scrollTrigger: { trigger: el, start: "top 85%" },
        });
      });

      // the two films tip back into place as they scroll in
      gsap.utils.toArray<HTMLElement>(".tilt-in").forEach((el, i) => {
        gsap.fromTo(
          el,
          { rotateX: 32, rotateY: i % 2 ? -10 : 10, y: 80, scale: 0.9, transformPerspective: 1400, transformOrigin: "50% 100%" },
          { rotateX: 0, rotateY: 0, y: 0, scale: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 98%", end: "top 45%", scrub: 0.6 } },
        );
      });

      // stickers and stats drop in with a bounce
      gsap.utils.toArray<HTMLElement>(".stat, .pop-in").forEach((el) => {
        gsap.from(el, { scale: 0.4, rotate: -12, opacity: 0, duration: 0.9, ease: "back.out(2.2)", scrollTrigger: { trigger: el, start: "top 88%" } });
      });

      // sentences and roster rows slide in, one after another
      gsap.utils.toArray<HTMLElement>(".sentences, .roster").forEach((group) => {
        gsap.from(group.querySelectorAll(".slide-in"), {
          x: 80,
          opacity: 0,
          rotate: 2,
          duration: 0.7,
          ease: "power3.out",
          stagger: 0.12,
          scrollTrigger: { trigger: group, start: "top 80%" },
        });
      });
      // the removed sentence gets stamped
      gsap.from(".stamp", { scale: 2.6, opacity: 0, rotate: -30, duration: 0.6, ease: "back.out(2)", delay: 0.4, scrollTrigger: { trigger: ".sentences", start: "top 70%" } });

      // city blocks grow out of the ground
      gsap.from(".bldg", { scale: 0, duration: 0.8, ease: "back.out(1.8)", stagger: 0.05, scrollTrigger: { trigger: ".city", start: "top 75%" } });

      // the Kiro window swings round to face you
      gsap.fromTo(
        ".swing-in",
        { rotateY: 38, rotateX: 10, x: -60, opacity: 0.2 },
        { rotateY: 10, rotateX: 4, x: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: ".swing-in", start: "top 95%", end: "top 40%", scrub: 0.6 } },
      );

      // the six parts start scattered in space and snap together
      gsap.utils.toArray<HTMLElement>(".part").forEach((el, i) => {
        const dir = i % 3 === 0 ? -1 : i % 3 === 2 ? 1 : 0;
        gsap.fromTo(
          el,
          { x: dir * 160, y: 140 + (i % 2) * 80, rotate: dir * 14 || (i % 2 ? -8 : 8), rotateX: 30, z: -200, transformPerspective: 1400 },
          { x: 0, y: 0, rotate: 0, rotateX: 0, z: 0, ease: "none", scrollTrigger: { trigger: ".parts", start: "top 95%", end: "top 35%", scrub: 0.8 } },
        );
      });

      // marquee bands lean with scroll speed
      const bands = gsap.utils.toArray<HTMLElement>(".band");
      ScrollTrigger.create({
        onUpdate: (self) => {
          const skew = gsap.utils.clamp(-8, 8, self.getVelocity() / -300);
          bands.forEach((b) => gsap.to(b, { skewX: skew, duration: 0.4, ease: "power3.out", overwrite: true }));
        },
      });

      // CTA lands with a thud
      gsap.from(".cta", { y: 120, rotate: -2, scale: 0.94, duration: 1, ease: "back.out(1.4)", scrollTrigger: { trigger: ".cta", start: "top 90%" } });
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
