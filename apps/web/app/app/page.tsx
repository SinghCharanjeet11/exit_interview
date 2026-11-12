import type { Metadata } from "next";
import { Suspense } from "react";
import ExplainApp from "@/components/app/ExplainApp";
import "./app.css";

type Search = Promise<Record<string, string | string[] | undefined>>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 120);

/** The tab title follows what is open: the line, the file, or the view, then the repository. */
export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const q = await searchParams;
  const repo = one(q.repo);
  const file = one(q.file);
  const line = one(q.line);
  const view = one(q.view);
  const where = view === "risk" ? "Knowledge at risk" : view === "people" ? "Contributors" : file ? (line ? `${file}:${line}` : file) : null;
  const title = [where, repo].filter(Boolean).join(" · ") || "Explain any line of code";
  return {
    title,
    description:
      "Open a public GitHub repository, click a line and see the commits, pull requests and issues that explain it, plus which files only one person understands.",
  };
}

export default function AppPage() {
  return (
    <Suspense fallback={<div className="app-state">Opening…</div>}>
      <ExplainApp />
    </Suspense>
  );
}
