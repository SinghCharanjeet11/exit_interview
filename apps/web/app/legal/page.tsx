import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/Mark";
import { Footer } from "@/components/landing/Sections";
import { LEGAL, LEGAL_PAGES } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Legal and policies",
  description: "Privacy, terms, acceptable use, cookies, AI disclosure, service providers, security, accessibility and licences for Exit Interview.",
};

export default function Legal() {
  return (
    <>
      <header className="legal-bar">
        <div className="legal-bar-inner">
          <Link href="/" className="brand" aria-label="Exit Interview home">
            <Mark size={24} />
            <span>Exit Interview</span>
          </Link>
          <Link href="/app" className="legal-bar-link">
            Open the app
          </Link>
        </div>
      </header>
      <main className="legal">
        <div className="legal-head">
          <h1>Legal and policies</h1>
          <p className="legal-date">Effective {LEGAL.effective}</p>
          <div className="legal-intro">
            <p>
              Everything about how Exit Interview handles data, the rules for using it, and the work it is built on.
              Questions: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
            </p>
          </div>
        </div>
        <ul className="legal-cards">
          {LEGAL_PAGES.map((p) => (
            <li key={p.href}>
              <Link href={p.href}>
                <b>{p.title}</b>
                <span>{p.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </>
  );
}
