import type { Metadata } from "next";
import { Suspense } from "react";
import ExplainApp from "@/components/app/ExplainApp";
import { appTitle } from "@/lib/app-url";
import type { View } from "@/lib/app-types";
import "./app.css";

type Search = Promise<Record<string, string | string[] | undefined>>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 120);

/** The tab title follows what is open: the line, the file, or the view, then the repository. */
export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const q = await searchParams;
  const view = (["change", "risk", "people"].includes(one(q.view) ?? "") ? one(q.view) : "explain") as View;
  const title = appTitle({
    repo: one(q.repo),
    file: view === "explain" ? one(q.file) : null,
    line: view === "explain" ? Number(one(q.line)) || null : null,
    end: view === "explain" ? Number(one(q.end)) || null : null,
    compare: view === "change" ? (one(q.compare) ?? null) : null,
    view,
    pr: Number(one(q.pr)) || null,
  });
  return {
    title,
    description:
      "Open a public GitHub repository, click a line and see the commits, pull requests and issues that explain it, plus which files only one person understands.",
  };
}

export default function AppPage() {
  return (
    <Suspense fallback={<div className="app" aria-busy="true" />}>
      <ExplainApp />
    </Suspense>
  );
}
