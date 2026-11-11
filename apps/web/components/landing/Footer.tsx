import Image from "next/image";
import Link from "next/link";
import { demo, shortDate } from "@/lib/demo";

export default function Footer() {
  return (
    <footer className="footer" aria-label="Site footer">
      <div className="tile-board">
        <div className="ft ft-statement">
          <p className="ft-big">Built for Kiroween 2026, in the Frankenstein category.</p>
          <p className="ft-small">
            MIT licensed. Answers summarise public history. The demo on this page was recorded from {demo.repo} on {shortDate(demo.recordedAt)}.
          </p>
        </div>
        <nav className="ft ft-nav" aria-label="Footer">
          <ul>
            <li>
              <Link href="/seance">Hold a séance</Link>
            </li>
            <li>
              <a href="#how">How a séance runs</a>
            </li>
            <li>
              <a href="#features">What the ghost knows</a>
            </li>
            <li>
              <a href="#questions">Questions</a>
            </li>
          </ul>
        </nav>
        <figure className="ft ft-pic">
          <Image src="/archive/planchette-1865.jpg" alt="Kirby's heart-shaped wooden planchette beside its paper box, about 1865" width={1920} height={1277} sizes="(max-width: 800px) 50vw, 18vw" />
          <figcaption>Kirby's planchette, about 1865. The pointer on this page is modelled on it.</figcaption>
        </figure>
        <figure className="ft ft-pic">
          <Image src="/archive/ibm-card-storage-1959.jpg" alt="Rows of boxed IBM punched cards in storage, 1959" width={1920} height={1516} sizes="(max-width: 800px) 50vw, 24vw" />
          <figcaption>Code before git: IBM card storage, 1959.</figcaption>
        </figure>
        <div className="ft ft-word" aria-hidden>
          Exit Interview
        </div>
        <Link className="ft ft-accent" href="/seance">
          <span>Hold a séance</span>
          <svg viewBox="0 0 48 48" width="56" height="56" aria-hidden>
            <path d="M8 40 L40 8 M16 8 H40 V32" fill="none" stroke="currentColor" strokeWidth="4" />
          </svg>
        </Link>
      </div>
      <p className="credits">
        Pictures: “Planchette given to Matthew Wilson by Robert Dale Owen”, Kirby and Co., public domain · “Seance at Baron von Erhardt's, table in air”,
        Bain News Service, public domain · Spirit photographs by Mumler and Buguet, Rijksmuseum, CC0 · “IBM card storage”, NARA, public domain. All via
        Wikimedia Commons.
      </p>
    </footer>
  );
}
