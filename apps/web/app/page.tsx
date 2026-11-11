import Image from "next/image";
import Link from "next/link";
import Hero3D from "@/components/landing/Hero3D";
import EvidenceTrail from "@/components/landing/EvidenceTrail";
import HowItWorks from "@/components/landing/HowItWorks";
import Graveyard from "@/components/landing/Graveyard";
import Features from "@/components/landing/Features";
import Faq from "@/components/landing/Faq";
import Cta from "@/components/landing/Cta";
import Footer from "@/components/landing/Footer";
import Motion from "@/components/landing/Motion";

export default function Home() {
  return (
    <>
      <header className="nav">
        <Link href="/" className="wordmark">
          Exit Interview
        </Link>
        <nav aria-label="Main">
          <a href="#trail-h">The thread</a>
          <a href="#how">How it works</a>
          <a href="#graveyard">Graveyard</a>
          <Link href="/seance">Open the app</Link>
        </nav>
      </header>

      <main>
        <Hero3D />
        <EvidenceTrail />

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
        <Graveyard />
        <Features />
        <Faq />
        <Cta />
      </main>
      <Footer />
      <Motion />
    </>
  );
}
