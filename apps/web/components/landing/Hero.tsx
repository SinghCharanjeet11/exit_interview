import Link from "next/link";
import LoopVideo from "@/components/landing/LoopVideo";

/** First screen: the promise, two ways in, and Sam at work. */
export default function Hero() {
  return (
    <section id="top" className="hero" aria-labelledby="hero-h">
      <div className="hero-copy">
        <h1 id="hero-h">Before you delete that line, know its story.</h1>
        <p className="hero-lead">
          Exit Interview reads the commits, pull requests and issues behind any line of code, tells you why it was written, and warns you before a
          change removes somebody&apos;s bug fix. Every sentence cites its source.
        </p>
        <div className="hero-actions">
          <Link href="/app" className="btn btn-amber">
            Try a real repository
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>
              <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <a href="#story" className="btn btn-ghost">
            See how it works
          </a>
        </div>
        <ul className="hero-facts">
          <li>In the browser, in Kiro and on pull requests</li>
          <li>
            <Link href="/open">Open any GitHub link, line or range</Link>
          </li>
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
