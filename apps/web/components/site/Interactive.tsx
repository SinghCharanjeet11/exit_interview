"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { demo } from "@/lib/demo";

/* ---------------- Steps: a pinned stack of three cards that deal in from depth ---------------- */

export function Steps({ children }: { children: React.ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const wide = window.matchMedia("(min-width: 1001px)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
    const update = () => {
      if (!wide.matches || still.matches) {
        cards.forEach((c) => (c.style.transform = ""));
        return;
      }
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / total));
      const f = p * (cards.length - 0.6);
      setStep(Math.min(cards.length - 1, Math.floor(f)));
      cards.forEach((c, i) => {
        const enter = Math.min(1, Math.max(0, f - i + 1)); // 0 → waiting below, 1 → in place
        const depth = Math.max(0, f - i - 1 + 1) - enter; // how far later cards have covered it
        const covered = Math.min(2, Math.max(0, f - i));
        if (i === 0) {
          c.style.transform = `translateY(${-covered * 22}px) scale(${1 - covered * 0.05}) rotate(${-covered * 1.5}deg)`;
        } else {
          const e = 1 - Math.pow(1 - enter, 3);
          c.style.transform =
            `translateY(${(1 - e) * 115 - covered * 22}%) rotateX(${(1 - e) * -28}deg) rotate(${(1 - e) * (i % 2 ? 6 : -6) - covered * 1.5}deg) ` +
            `scale(${1 - Math.max(0, covered) * 0.05})`;
        }
        c.style.zIndex = String(10 + i);
        void depth;
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <section id="how" ref={section} className="steps" aria-labelledby="how-h">
      <div className="steps-pin">
        <div className="steps-copy">
          <h2 id="how-h" className="d2">
            One line. <span className="hl hl-orange">Three moves.</span>
          </h2>
          <p className="lead">
            Here is how Exit Interview answered “why does <code>optionsSuccessStatus</code> default to 204?” for expressjs/cors, using only its public
            history.
          </p>
          <div className="step-dots" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className={i <= step ? "on" : undefined} />
            ))}
          </div>
          <div className="steps-film">
            <video src="/media/code-strata.mp4" autoPlay muted loop playsInline preload="metadata" aria-label="Glass layers etched with code, lit by a beam" />
          </div>
        </div>
        <div className="deck">{children}</div>
      </div>
    </section>
  );
}

/* ---------------- Risk: an isometric city of real files ---------------- */

function colourFor(share: number) {
  if (share >= 0.95) return "var(--lavender)";
  if (share >= 0.8) return "#6f7dff";
  return "var(--blue)";
}

export function Risk() {
  const files = demo.hauntedFiles.slice(0, 12);
  const max = Math.max(...files.map((f) => f.lines));
  const [on, setOn] = useState(1);
  const f = files[on]!;
  const people = demo.ghosts.slice(0, 5);
  const tints = ["var(--lavender)", "#8f9bff", "#cfd0ff", "#a7b0ff", "var(--green)"];

  return (
    <section id="risk" className="section" aria-labelledby="risk-h">
      <div className="section-head">
        <h2 id="risk-h" className="d2 split">
          See which files <span className="hl hl-lilac">one person</span> understands.
        </h2>
        <p className="lead">
          Every block is a real file in {demo.repo}. Height is its size; colour is how much of it was written by people who have left.
        </p>
      </div>
      <div className="risk">
        <div className="city-wrap">
          <div className="city">
            {files.map((x, i) => (
              <button
                key={x.file}
                type="button"
                className={`bldg${i === on ? " is-on" : ""}`}
                style={{ ["--h" as string]: `${Math.max(18, Math.round((x.lines / max) * 150))}px`, ["--c" as string]: colourFor(x.departedShare) }}
                onMouseEnter={() => setOn(i)}
                onFocus={() => setOn(i)}
                onClick={() => setOn(i)}
                aria-label={`${x.file}: ${x.lines} lines, ${Math.round(x.departedShare * 100)}% by people who left, bus factor ${x.busFactor}`}
              >
                <i className="s1" />
                <i className="s2" />
                <i className="top" />
              </button>
            ))}
          </div>
          <div className="city-tip" aria-live="polite">
            <strong>{f.file}</strong>
            <span>
              {f.lines.toLocaleString("en-GB")} lines · {Math.round(f.departedShare * 100)}% by people who left · bus factor {f.busFactor}
            </span>
            <span style={{ color: "var(--muted)" }}>Mostly written by {f.authors[0]?.name}</span>
          </div>
          <div className="legend" aria-hidden>
            <span className="chip"><i className="key" style={{ background: "var(--lavender)" }} /> 95%+ left</span>
            <span className="chip"><i className="key" style={{ background: "#6f7dff" }} /> 80%+</span>
            <span className="chip"><i className="key" style={{ background: "var(--blue)" }} /> less</span>
          </div>
        </div>
        <div>
          <ul className="roster">
            {people.map((p, i) => (
              <li key={p.name} className="slide-in">
                <span className="avatar" style={{ background: tints[i % tints.length], color: "var(--ink)" }}>
                  {p.name
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <span>
                  {p.name}
                  <small>
                    {new Date(p.firstCommit).getUTCFullYear()}–{new Date(p.lastCommit).getUTCFullYear()} · {p.commits} commits
                  </small>
                </span>
                <span className={`chip ${p.departed ? "chip-gone" : "chip-here"}`}>{p.departed ? "Left" : "Active"}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ---------------- CTA ---------------- */

export function Cta() {
  const router = useRouter();
  const [repo, setRepo] = useState("expressjs/cors");
  const [error, setError] = useState("");
  return (
    <section className="cta" aria-labelledby="cta-h">
      <div className="cta-copy">
        <h2 id="cta-h" className="d2">
          Point it at a repository.
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = repo.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/\/$/, "");
            if (!/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(clean)) {
              setError("Use owner/repository, for example expressjs/cors.");
              return;
            }
            router.push(`/app?repo=${encodeURIComponent(clean)}`);
          }}
        >
          <label htmlFor="cta-repo">Public GitHub repository</label>
          <div className="cta-row">
            <input
              id="cta-repo"
              value={repo}
              onChange={(e) => {
                setRepo(e.target.value);
                setError("");
              }}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "cta-error" : undefined}
            />
            <button type="submit" className="btn btn-ink">
              Open
            </button>
          </div>
          {error && (
            <p id="cta-error" className="cta-error">
              {error}
            </p>
          )}
        </form>
      </div>
      <figure className="polaroid pop-in" style={{ margin: 0 }}>
        <Image src="/media/key-visual-2.jpg" alt="A developer's desk from above: laptop with one line highlighted, notebook with a hand-drawn timeline" width={2752} height={1536} sizes="(max-width: 1000px) 90vw, 40vw" />
        <p>For the engineer who inherits the code.</p>
      </figure>
    </section>
  );
}
