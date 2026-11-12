import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/site/Hero";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page does not exist. Go back to Exit Interview or open the app.",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <main className="nf">
      <Link href="/" className="wordmark nf-mark" aria-label="Exit Interview home">
        <Mark size={30} />
        Exit Interview
      </Link>
      <div className="nf-body">
        <p className="nf-code" aria-hidden>
          404
        </p>
        <h1 className="d2">This page has no history.</h1>
        <p className="lead">No commit ever created it. The link may be mistyped, or the page may have moved.</p>
        <div className="hero-actions">
          <Link href="/" className="btn">
            Back to the home page
            <span className="plus" aria-hidden>
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </Link>
          <Link href="/app" className="btn btn-quiet">
            Open the app
          </Link>
        </div>
      </div>
    </main>
  );
}
