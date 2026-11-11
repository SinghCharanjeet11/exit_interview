import Link from "next/link";
import Hero from "@/components/site/Hero";
import { Bands, Faq, Footer, Kiro, Parts, Problem, StepCards, Trust } from "@/components/site/Sections";
import { Cta, Risk, Steps } from "@/components/site/Interactive";
import Motion from "@/components/site/Motion";

export default function Home() {
  return (
    <>
      <header className="nav">
        <Link href="/" className="wordmark" aria-label="Exit Interview home">
          <span className="mark" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          Exit Interview
        </Link>
        <nav className="nav-links" aria-label="Main">
          <a href="#how">How it works</a>
          <a href="#risk">Knowledge at risk</a>
          <a href="#kiro">Kiro</a>
          <Link href="/app" className="btn">
            Open the app
          </Link>
        </nav>
      </header>
      <main>
        <Hero />
        <Bands />
        <Problem />
        <Steps>
          <StepCards />
        </Steps>
        <Trust />
        <Risk />
        <Kiro />
        <Parts />
        <Cta />
        <Faq />
      </main>
      <Footer />
      <Motion />
    </>
  );
}
