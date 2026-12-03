import type { Metadata } from "next";
import Link from "next/link";
import OpenRedirect from "@/components/open/OpenRedirect";

export const metadata: Metadata = { title: "Opening from GitHub", robots: { index: false } };

/** /github.com/owner/repo/blob/main/file.js#L12: open the same place in the app. */
export default function FromGitHub() {
  return (
    <main className="open-wait">
      <p role="status">Opening the GitHub link…</p>
      <OpenRedirect fromPath />
      <p>
        <Link href="/open">How opening from GitHub works</Link>
      </p>
    </main>
  );
}
