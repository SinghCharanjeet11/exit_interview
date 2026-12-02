import Link from "next/link";
import LoopVideo from "@/components/landing/LoopVideo";

/** First screen: the promise, two ways in, and Sam at work. */
export default function Hero() {
  return (
    <section id="top" className="hero" aria-labelledby="hero-h">
      <div className="hero-copy">
        <h1 id="hero-h">Know why every line of code exists.</h1>
        <p className="hero-lead">
          Exit Interview reads the commits, pull requests and issues behind any line of code and tells you why it was written, and warns you before
          a clean-up deletes a line that was somebody&apos;s bug fix. Every sentence cites its source.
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
          <li>Checks pull requests before they merge</li>
        </ul>
      </div>

      <div className="hero-visual">
        <div className="hero-film">
          <LoopVideo src="/story/hero.mp4" poster="/story/hero.webp" label="Sam smiling at a laptop in warm lamp light, small points of light above it" eager />
        </div>
      </div>
    </section>
  );
}
