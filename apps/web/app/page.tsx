import Link from "next/link";
import Hero, { Mark } from "@/components/site/Hero";
import LineDemo from "@/components/site/LineDemo";
import { Bands, Faq, Footer, Kiro, Parts, Problem, StepCards, Trust } from "@/components/site/Sections";
import { Cta, Risk, Steps } from "@/components/site/Interactive";
import Motion from "@/components/site/Motion";

export default function Home() {
  return (
    <>
      <header className="nav">
        <Link href="/" className="wordmark" aria-label="Exit Interview home">
          <Mark size={26} />
          Exit Interview
        </Link>
        <nav className="pill-nav glass" aria-label="Main">
          <a href="#" className="is-on">
            Home
          </a>
          <a href="#demo">Demo</a>
          <a href="#how">How it works</a>
          <a href="#risk">Knowledge at risk</a>
          <a href="#kiro">Kiro</a>
        </nav>
        <Link href="/app" className="nav-cta">
          Open the app
        </Link>
      </header>
      <main>
        <Hero />
        <Bands />
        <LineDemo />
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
