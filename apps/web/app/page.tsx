import Image from "next/image";
import Link from "next/link";
import SeanceFragment from "@/components/landing/SeanceFragment";
import Showcase from "@/components/landing/Showcase";
import HowItWorks from "@/components/landing/HowItWorks";
import Features from "@/components/landing/Features";
import Faq from "@/components/landing/Faq";
import Cta from "@/components/landing/Cta";
import Footer from "@/components/landing/Footer";
import Reveal from "@/components/landing/Reveal";

export default function Home() {
  return (
    <>
      <header className="nav">
        <Link href="/" className="wordmark">
          Exit Interview
        </Link>
        <nav aria-label="Main">
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#questions">Questions</a>
          <Link href="/seance">Open the app</Link>
        </nav>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-h">
          <div className="hero-copy">
            <h1 id="hero-h" className="h-hero">
              Ask the ghost who wrote it
            </h1>
            <p className="hero-lead">
              Exit Interview reads the commits, pull requests, reviews and issues behind any line of code and tells you why it exists. Every sentence links
              to its source.
            </p>
            <Link href="/seance" className="btn">
              Hold a séance
            </Link>
          </div>
          <div className="stage">
            <SeanceFragment />
          </div>
        </section>

        <Showcase />

        <figure className="rest">
          <div className="shutter">
            <Image
              src="/archive/seance-1909.jpg"
              alt="Six people seated around a table at a séance, hands resting on it, in a cluttered room"
              width={1920}
              height={1406}
              sizes="100vw"
              loading="eager"
            />
          </div>
          <figcaption>A séance at Baron von Erhardt's, about 1909. Bain News Service.</figcaption>
        </figure>

        <HowItWorks />
        <Features />
        <Faq />
        <Cta />
      </main>
      <Footer />
      <Reveal />
    </>
  );
}
