"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/**
 * A muted Flow loop that only downloads and plays while it is on screen (or `active`).
 * With reduced motion, or before it loads, the still poster shows instead.
 */
export default function LoopVideo({
  src,
  poster,
  label,
  active = true,
  eager = false,
  className,
}: {
  src: string;
  poster: string;
  label: string;
  active?: boolean;
  eager?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(eager);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setVisible(!!e?.isIntersecting);
        if (e?.isIntersecting) setNear(true);
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active && visible && !reduced) v.play().catch(() => undefined);
    else v.pause();
  }, [active, visible, reduced, near]);

  return (
    <div ref={box} className={`loop${className ? ` ${className}` : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={poster} alt={label} className="loop-poster" loading={eager ? "eager" : "lazy"} decoding="async" />
      {near && !reduced && <video ref={video} className="loop-video" src={src} muted loop playsInline preload={eager ? "auto" : "metadata"} aria-hidden />}
    </div>
  );
}
