import type { Metadata } from "next";
import { Suspense } from "react";
import ExplainApp from "@/components/app/ExplainApp";
import "./app.css";

export const metadata: Metadata = {
  title: "Exit Interview",
  description: "Open a public repository, pick a line and ask why it exists.",
};

export default function AppPage() {
  return (
    <Suspense fallback={<div className="app-state">Opening…</div>}>
      <ExplainApp />
    </Suspense>
  );
}
