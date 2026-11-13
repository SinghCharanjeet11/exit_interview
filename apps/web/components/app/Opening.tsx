"use client";

import { formatSize, plural, type OpenStages } from "@/lib/app-types";

type Step = { key: string; label: string; state: "todo" | "active" | "done"; value?: string | null };

/** While a repository opens: the real stages from the server, over a faint outline of the workspace. */
export default function Opening({ slug, stages, error, onRetry, onExample }: { slug: string; stages: OpenStages; error: string; onRetry: () => void; onExample: () => void }) {
  const steps: Step[] = [
    { key: "check", label: "Checking the repository on GitHub", state: stages.check, value: formatSize(stages.sizeKb) },
    {
      key: "clone",
      label: stages.cached ? "Using the copy already downloaded" : "Downloading its full history",
      state: stages.clone,
      value: stages.clone === "active" && !stages.cached ? "can take a minute" : null,
    },
    { key: "files", label: "Listing the files", state: stages.files, value: stages.count != null ? plural(stages.count, "file") : null },
  ];

  return (
    <main className="opening" aria-busy={!error}>
      <div className="opening-card" role={error ? "alert" : "status"} aria-live="polite">
        {error ? (
          <>
            <h1>{slug} didn&apos;t open</h1>
            <p className="opening-error">{error}</p>
            <div className="opening-actions">
              <button type="button" className="btn-amber" onClick={onRetry}>
                Try again
              </button>
              <button type="button" className="btn-quiet" onClick={onExample}>
                Open expressjs/cors instead
              </button>
            </div>
          </>
        ) : (
          <>
            <h1>
              Opening <span className="mono">{slug}</span>
            </h1>
            <ol className="stages">
              {steps.map((s) => (
                <li key={s.key} className={`stage is-${s.state}`}>
                  <span className="stage-dot" aria-hidden />
                  <span className="stage-label">
                    {s.label}
                    <span className="sr-only"> ({s.state === "done" ? "done" : s.state === "active" ? "in progress" : "waiting"})</span>
                  </span>
                  {s.value && <span className="stage-value">{s.value}</span>}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
      <div className="ghost-layout" aria-hidden>
        <div className="ghost-files">
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} style={{ width: `${55 + ((i * 37) % 40)}%` }} />
          ))}
        </div>
        <div className="ghost-code">
          {Array.from({ length: 16 }, (_, i) => (
            <i key={i} style={{ width: `${20 + ((i * 53) % 65)}%`, marginLeft: `${(i % 4) * 4}%` }} />
          ))}
        </div>
        <div className="ghost-panel">
          {Array.from({ length: 6 }, (_, i) => (
            <i key={i} style={{ width: `${60 + ((i * 29) % 35)}%` }} />
          ))}
        </div>
      </div>
    </main>
  );
}
