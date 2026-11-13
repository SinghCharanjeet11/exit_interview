"use client";

import { useState } from "react";
import { repoLink, whenOpened, type Visit } from "@/lib/recent";

/** Repositories opened in this browser. Each is a plain link, so it can also open in a new tab. */
export default function RepoHistory({
  visits,
  current,
  filter = "",
  limit = 8,
  onOpen,
  onForget,
  onClear,
}: {
  visits: Visit[];
  current?: string | null;
  filter?: string;
  limit?: number;
  onOpen: (slug: string) => void;
  onForget: (slug: string) => void;
  onClear: () => void;
}) {
  const [all, setAll] = useState(false);
  const q = filter.trim().toLowerCase();
  const list = visits.filter((v) => v.slug !== current && (!q || v.slug.toLowerCase().includes(q)));
  if (visits.filter((v) => v.slug !== current).length === 0) return null;
  const shown = all ? list : list.slice(0, limit);

  return (
    <section className="history" aria-labelledby="history-h">
      <div className="history-head">
        <h2 id="history-h">
          Your history <span>{visits.length}</span>
        </h2>
        <button type="button" className="history-clear" onClick={onClear}>
          Clear
        </button>
      </div>
      <ul>
        {shown.map((v) => (
          <li key={v.slug}>
            <a
              href={repoLink(v.slug)}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                onOpen(v.slug);
              }}
            >
              <span className="mono">{v.slug}</span>
              <span className="history-when">{whenOpened(v.at)}</span>
            </a>
            <button type="button" className="history-x" aria-label={`Remove ${v.slug} from history`} onClick={() => onForget(v.slug)}>
              ×
            </button>
          </li>
        ))}
        {shown.length === 0 && <li className="history-none">No repository in your history matches “{filter}”.</li>}
      </ul>
      {list.length > limit && (
        <button type="button" className="history-more" onClick={() => setAll((a) => !a)}>
          {all ? "Show fewer" : `Show all ${list.length}`}
        </button>
      )}
      <p className="history-note">Kept only in this browser. Nothing about what you open is stored on a server.</p>
    </section>
  );
}
