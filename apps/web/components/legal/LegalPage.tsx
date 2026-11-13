import Link from "next/link";
import { Mark } from "@/components/Mark";
import { Footer } from "@/components/landing/Sections";
import { LEGAL, LEGAL_PAGES } from "@/lib/legal";

export interface LegalSection {
  id: string;
  title: string;
  body: React.ReactNode;
}

/** Shared layout for every policy page: title, date, contents, sections, and the other policies. */
export default function LegalPage({ path, title, intro, sections }: { path: string; title: string; intro: React.ReactNode; sections: LegalSection[] }) {
  return (
    <>
      <header className="legal-bar">
        <div className="legal-bar-inner">
          <Link href="/" className="brand" aria-label="Exit Interview home">
            <Mark size={24} />
            <span>Exit Interview</span>
          </Link>
          <Link href="/legal" className="legal-bar-link">
            All policies
          </Link>
        </div>
      </header>
      <main className="legal">
        <div className="legal-head">
          <h1>{title}</h1>
          <p className="legal-date">Effective {LEGAL.effective}</p>
          <div className="legal-intro">{intro}</div>
        </div>
        <div className="legal-grid">
          <aside className="legal-side" aria-label="On this page">
            <p>On this page</p>
            <ol>
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>{s.title}</a>
                </li>
              ))}
            </ol>
            <p>Other policies</p>
            <ul>
              {LEGAL_PAGES.filter((p) => p.href !== path).map((p) => (
                <li key={p.href}>
                  <Link href={p.href}>{p.title}</Link>
                </li>
              ))}
            </ul>
          </aside>
          <article className="legal-body">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`}>
                <h2 id={`${s.id}-h`}>
                  <span>{i + 1}.</span> {s.title}
                </h2>
                {s.body}
              </section>
            ))}
            <p className="legal-contact">
              Questions about this page: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
            </p>
          </article>
        </div>
      </main>
      <Footer />
    </>
  );
}

/** A plain email link to the team. */
export function Mail({ subject }: { subject?: string }) {
  const href = `mailto:${LEGAL.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
  return <a href={href}>{LEGAL.email}</a>;
}
