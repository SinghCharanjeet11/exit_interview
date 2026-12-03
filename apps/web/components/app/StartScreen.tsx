"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import RepoHistory from "@/components/app/RepoHistory";
import { clearHistory, forgetRepo, readHistory, type Visit } from "@/lib/recent";

const EXAMPLES = [
  { slug: "expressjs/cors", what: "Express CORS middleware, 13 years of history" },
  { slug: "https://github.com/expressjs/cors/pull/35", label: "expressjs/cors#35", what: "A pull request that rewrites two fixes. See what it would undo" },
  { slug: "jshttp/vary", what: "A tiny HTTP header helper used everywhere" },
];

/** First screen of the app when no repository is open: one box, examples, and what you opened before. */
export default function StartScreen({ onOpen }: { onOpen: (slug: string) => void }) {
  const [value, setValue] = useState("");
  const [visits, setVisits] = useState<Visit[]>([]);
  useEffect(() => setVisits(readHistory()), []);

  return (
    <main className="start">
      <div className="start-copy">
        <h1>Which code are you trying to understand?</h1>
        <p className="start-lead">
          Paste a public GitHub repository and pick any line to get the reason it exists, built from its commits, pull requests and issues,
          with a source for every sentence. Paste a pull request instead to see which lines it removes that were written on purpose.
        </p>
        <form
          className="start-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (value.trim()) onOpen(value.trim());
          }}
        >
          <label htmlFor="start-repo" className="sr-only">
            GitHub repository
          </label>
          <input
            id="start-repo"
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="owner/name, or any GitHub link: file, line, pull request"
            spellCheck={false}
            autoComplete="off"
          />
          <button type="submit" className="btn-amber" disabled={!value.trim()}>
            Open
          </button>
        </form>

        <div className="start-lists">
          <section aria-labelledby="examples-h">
            <h2 id="examples-h">Try one of these</h2>
            <ul className="start-examples">
              {EXAMPLES.map((x) => (
                <li key={x.slug}>
                  <button type="button" onClick={() => onOpen(x.slug)}>
                    <span className="mono">{"label" in x ? x.label : x.slug}</span>
                    <span>{x.what}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <RepoHistory visits={visits} onOpen={onOpen} onForget={(r) => setVisits(forgetRepo(r))} onClear={() => setVisits(clearHistory())} />
      </div>

      <figure className="start-art">
        <Image src="/story/hero.webp" alt="Sam, a developer, smiling at a laptop in warm lamp light" width={1600} height={893} priority sizes="(max-width: 900px) 92vw, 44vw" />
        <figcaption>
          <span>Public repositories only.</span> The first visit downloads the history; after that it opens instantly.
        </figcaption>
        <p className="start-legal">
          <a href="/open">Open from GitHub</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/ai">AI disclosure</a>
        </p>
      </figure>
    </main>
  );
}
