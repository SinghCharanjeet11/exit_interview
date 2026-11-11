import type { Metadata } from "next";
import { Suspense } from "react";
import SeanceApp from "@/components/app/SeanceApp";
import "./seance.css";

export const metadata: Metadata = {
  title: "Séance — Exit Interview",
  description: "Open a public repository, pick a line and ask why it exists.",
};

export default function SeancePage() {
  return (
    <Suspense fallback={<div className="app-state">Opening the séance…</div>}>
      <SeanceApp />
    </Suspense>
  );
}
