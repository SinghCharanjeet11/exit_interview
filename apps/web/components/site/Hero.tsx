"use client";

import Link from "next/link";
import { useRef } from "react";
import { answerFor, demo, monthYear } from "@/lib/demo";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/** The mark: three layers of a file's history, the middle one lit. */
export function Mark({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden>
      <rect x="18" y="26" width="84" height="14" rx="7" fill="#ffffff" />
      <rect x="30" y="53" width="72" height="14" rx="7" fill="#39ff14" />
      <rect x="18" y="80" width="84" height="14" rx="7" fill="#ffffff" />
    </svg>
  );
}

export default function Hero() {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const line12 = answerFor(12)!;
  const writer = line12.history.find((h) => !h.noise);
  const risky = demo.hauntedFiles.filter((f) => f.departedShare >= 0.5).length;
  const ev = (suffix: string) => line12.evidence.find((e) => e.url.endsWith(suffix));
  const commit = writer ? line12.evidence.find((e) => e.kind === "commit" && e.url.endsWith(writer.sha)) : undefined;
  const pr = ev("/pull/66");
  const issue = ev("/issues/73");
  const strip = (t?: string) => (t ?? "").replace(/^(PR|Issue) #\d+:\s*/, "");
  const tags = [
    {
      cls: "t1",
      label: `commit ${writer?.sha.slice(0, 7) ?? ""}`,
      title: writer?.subject ?? "",
      meta: writer ? `${writer.author} · ${monthYear(writer.date)}` : "",
      url: commit?.url ?? `https://github.com/${demo.repo}/commits`,
    },
    { cls: "t2", label: "PR #66 · review", title: strip(pr?.title), meta: pr ? `${pr.author} · ${monthYear(pr.date)}` : "", url: pr?.url ?? "#demo" },
    { cls: "t3", label: "issue #73", title: strip(issue?.title), meta: issue ? `${issue.author} · ${monthYear(issue.date)}` : "", url: issue?.url ?? "#demo" },
  ];

  return (
    <section
      ref={ref}
      className="hero"
      aria-labelledby="hero-h"
      onPointerMove={(e) => {
        if (reduced || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        ref.current.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        ref.current.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      }}
    >
      <div className="orb">
        <div className="orb-tilt" aria-hidden>
          <video className="orb-video" src="/media/orb.mp4" poster="/media/orb-still.jpg" autoPlay muted loop playsInline preload="auto" />
          <div className="orb-mark">
            <Mark />
          </div>
        </div>
        {tags.map((t) => (
          <a key={t.cls} className={`orb-tag ${t.cls}`} href={t.url} target="_blank" rel="noreferrer">
            <span className="orb-tag-head">
              <i /> {t.label}
            </span>
            <span className="orb-tag-more">
              {t.title}
              <small>{t.meta}</small>
            </span>
          </a>
        ))}
      </div>

      <div className="hero-copy rise">
        <h1 id="hero-h" className="hero-title">
          Know why every line <span>of code exists</span>
        </h1>
        <p className="lead">
          Exit Interview reads the commits, pull requests, reviews and issues behind any line and explains it, with a source for every sentence.
        </p>
        <div className="hero-actions">
          <Link href="/app" className="btn">
            Try it on a repository
            <span className="plus" aria-hidden>
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </Link>
          <a href="#demo" className="btn btn-quiet">
            See it work
          </a>
        </div>
      </div>

      <dl className="hero-stats rise" style={{ animationDelay: "0.2s" }}>
        <div>
          <dt>Versions traced</dt>
          <dd>{demo.versions.length}</dd>
        </div>
        <div>
          <dt>Files at risk in {demo.repo}</dt>
          <dd>
            {risky}/{demo.hauntedFiles.length}
          </dd>
        </div>
        <div>
          <dt>Automated tests</dt>
          <dd>45</dd>
        </div>
        <div>
          <dt>Tools inside Kiro</dt>
          <dd>4</dd>
        </div>
      </dl>

      <p className="hero-note">Built for Kiroween 2026 · Frankenstein category</p>
    </section>
  );
}
