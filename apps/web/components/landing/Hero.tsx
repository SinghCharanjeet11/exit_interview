import Link from "next/link";
import RichText from "@/components/RichText";
import LoopVideo from "@/components/landing/LoopVideo";
import { answerFor, demo, monthYear } from "@/lib/demo";

/** First screen: the promise, two ways in, and Sam with a real recorded answer beside them. */
export default function Hero() {
  const a = answerFor(12)!;
  const writer = a.history.find((h) => !h.noise);
  const first = a.answer.sentences[0];

  return (
    <section id="top" className="hero" aria-labelledby="hero-h">
      <div className="hero-copy">
        <h1 id="hero-h">Know why every line of code exists.</h1>
        <p className="hero-lead">
          Exit Interview reads the commits, pull requests and issues behind any line of code and tells you why it was written. Every sentence cites
          its source. If there is no source, it isn&apos;t said.
        </p>
        <div className="hero-actions">
          <Link href="/app" className="btn btn-amber">
            Try it on a repository
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>
              <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <a href="#story" className="btn btn-ghost">
            Watch Sam&apos;s first week
          </a>
        </div>
        <ul className="hero-facts">
          <li>Works in the browser and inside Kiro</li>
          <li>Only public history, never guesses</li>
        </ul>
      </div>

      <div className="hero-visual">
        <div className="hero-film">
          <LoopVideo src="/story/hero.mp4" poster="/story/hero.webp" label="Sam smiling at a laptop in warm lamp light, small points of light above it" eager />
        </div>
        <figure className="hero-card" aria-label={`A real answer for line ${a.line} of ${demo.file} in ${demo.repo}`}>
          <div className="hero-card-code">
            <span className="no">{a.line}</span>
            <code>{demo.source[a.line - 1]?.trim()}</code>
          </div>
          <figcaption>
            <p className="hero-card-who">
              Written by <strong>{writer?.author}</strong>, {writer ? monthYear(writer.date) : ""}
            </p>
            {first && (
              <p className="hero-card-text">
                <RichText text={first.text} />{" "}
                {first.cites.map((c) => (
                  <span key={c} className="cite">
                    {c}
                  </span>
                ))}
              </p>
            )}
            <p className="hero-card-src">
              {demo.repo} · {demo.file}
            </p>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
