import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/Mark";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page does not exist. Go back to Exit Interview or open the app.",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <main className="nf">
      <Link href="/" className="brand nf-mark" aria-label="Exit Interview home">
        <Mark size={26} />
        <span>Exit Interview</span>
      </Link>
      <div className="nf-body">
        <p className="nf-code">404</p>
        <h1>This page has no history.</h1>
        <p className="lead">No commit ever created it. The link may be mistyped, or the page may have moved.</p>
        <div className="hero-actions">
          <Link href="/" className="btn btn-amber">
            Back to the home page
          </Link>
          <Link href="/app" className="btn btn-ghost">
            Open the app
          </Link>
        </div>
      </div>
    </main>
  );
}
