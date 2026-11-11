"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Cta() {
  const router = useRouter();
  const [repo, setRepo] = useState("expressjs/cors");
  const [view, setView] = useState<"line" | "haunted">("line");
  const [error, setError] = useState("");

  return (
    <section className="cta" aria-labelledby="cta-h">
      <div className="cta-copy">
        <h2 id="cta-h" className="h-cta reveal">
          Raise your dead
        </h2>
        <p className="reveal">Exit Interview clones the repository, reads its history and opens the séance. Every answer cites its sources.</p>
      </div>
      <form
        className="dialog reveal"
        data-ui
        onSubmit={(e) => {
          e.preventDefault();
          const clean = repo.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/\/$/, "");
          if (!/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(clean)) {
            setError("Use the form owner/repository, for example expressjs/cors.");
            return;
          }
          router.push(`/seance?repo=${encodeURIComponent(clean)}&view=${view}`);
        }}
      >
        <p className="dialog-title">Summon a ghost</p>
        <label htmlFor="cta-repo" className="dialog-label">
          Public GitHub repository
        </label>
        <input
          id="cta-repo"
          className="dialog-input"
          value={repo}
          onChange={(e) => {
            setRepo(e.target.value);
            setError("");
          }}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "cta-error" : undefined}
        />
        {error && (
          <p id="cta-error" className="dialog-error">
            {error}
          </p>
        )}
        <div className="segmented" role="radiogroup" aria-label="Start with">
          <button type="button" role="radio" aria-checked={view === "line"} onClick={() => setView("line")}>
            Ask about a line
          </button>
          <button type="button" role="radio" aria-checked={view === "haunted"} onClick={() => setView("haunted")}>
            Map haunted files
          </button>
        </div>
        <button type="submit" className="dialog-submit">
          Summon
        </button>
      </form>
    </section>
  );
}
