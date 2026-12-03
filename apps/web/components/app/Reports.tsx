"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { monthYear, shortDate } from "@/lib/demo";
import { initials, plural, type DataWindow, type RiskData } from "@/lib/app-types";

/** Handover spec, Req 1.2: every ownership number says which history it came from. */
function WindowNote({ w, headDate }: { w?: DataWindow; headDate: string }) {
  if (!w) return null;
  return (
    <p className="report-window">
      From {plural(w.commits, "commit")} between {monthYear(w.from)} and {monthYear(w.to)}. Inactive means no commit in the {w.inactiveAfterDays} days
      before the latest one ({shortDate(headDate)}); it doesn&apos;t say whether someone left the project.
    </p>
  );
}

function Loading({ slug }: { slug: string }) {
  return (
    <div className="report-loading" role="status">
      <span className="spinner" aria-hidden />
      <div>
        <p className="report-loading-title">Reading every commit in {slug}…</p>
        <p>Counting who wrote each line that is still in the code today.</p>
      </div>
    </div>
  );
}

/* ---------------- Knowledge at risk ---------------- */

export function RiskView({ slug, data, error, onOpenFile }: { slug: string; data: RiskData | null; error: string; onOpenFile: (f: string) => void }) {
  const [onlyOne, setOnlyOne] = useState(false);
  if (error) return <p className="report-error" role="alert">{error}</p>;
  if (!data) return <Loading slug={slug} />;

  const files = data.hauntedFiles;
  const atRisk = files.filter((f) => f.departedShare >= 0.5).length;
  const single = files.filter((f) => f.busFactor === 1).length;
  const left = data.ghosts.filter((g) => g.departed).length;
  const shown = onlyOne ? files.filter((f) => f.busFactor === 1) : files;

  return (
    <div className="report">
      <header className="report-head">
        <h1>Knowledge at risk in {slug}</h1>
        <p>Files whose code was mostly written by people who no longer commit, and who else could review changes to them.</p>
        <WindowNote w={data.window} headDate={data.headDate} />
      </header>

      <dl className="stats">
        <div>
          <dt>Files mostly written by inactive contributors</dt>
          <dd>
            {atRisk}
            <span> of {files.length}</span>
          </dd>
        </div>
        <div>
          <dt>Files where one person wrote most of it</dt>
          <dd>
            {single}
            <span> of {files.length}</span>
          </dd>
        </div>
        <div>
          <dt>Inactive contributors</dt>
          <dd>
            {left}
            <span> of {data.ghosts.length}</span>
          </dd>
        </div>
      </dl>

      <div className="report-tools">
        <label className="toggle">
          <input type="checkbox" checked={onlyOne} onChange={(e) => setOnlyOne(e.target.checked)} />
          <span>Only files one person holds</span>
        </label>
        <p className="report-hint">Open a file to ask about any of its lines.</p>
      </div>

      <ol className="risk-list">
        {shown.map((f) => (
          <li key={f.file}>
            <button type="button" className="risk-row" onClick={() => onOpenFile(f.file)}>
              <span className="risk-file">
                <span className="risk-dir">{f.file.includes("/") ? f.file.slice(0, f.file.lastIndexOf("/") + 1) : ""}</span>
                {f.file.slice(f.file.lastIndexOf("/") + 1)}
              </span>
              <span className="risk-share">
                <span className="bar" aria-hidden>
                  <span style={{ width: `${Math.round(f.departedShare * 100)}%` }} />
                </span>
                <span className="risk-pct">{Math.round(f.departedShare * 100)}%</span>
                <span className="sr-only"> written by inactive contributors</span>
              </span>
              <span className={`bus${f.busFactor === 1 ? " is-one" : ""}`}>{f.busFactor === 1 ? "1 person" : `${f.busFactor} people`}</span>
              <span className="risk-people">
                {f.authors.slice(0, 4).map((a) => (
                  <span key={a.name} className={`avatar sm${a.departed ? " is-gone" : ""}`} title={`${a.name}: ${Math.round(a.share * 100)}% of lines${a.departed ? ", inactive" : ""}`}>
                    {initials(a.name)}
                  </span>
                ))}
                {f.candidate ? (
                  <span
                    className="risk-main"
                    title={`Candidate reviewer: ${f.candidate.name} is active and wrote ${Math.round(f.candidate.share * 100)}% of this file. A starting point, not a confirmed expert.`}
                  >
                    Ask {f.candidate.name}
                  </span>
                ) : (
                  <span className="risk-main is-none" title="Nobody who wrote this file still commits.">
                    Nobody active
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
        {shown.length === 0 && <li className="report-empty">No file here is held by a single person.</li>}
      </ol>
      <p className="report-foot">
        Share = lines added by inactive contributors ÷ all lines added to the file. One person = the fewest people who together wrote more than half
        the file. &ldquo;Ask&rdquo; names the active contributor who wrote the most of it: a candidate reviewer based on commits, not a confirmed expert.
      </p>
    </div>
  );
}

/* ---------------- People ---------------- */

export function PeopleView({
  slug,
  data,
  error,
  onOpenFile,
  exists,
  onNotice,
}: {
  slug: string;
  data: RiskData | null;
  error: string;
  onOpenFile: (f: string) => void;
  exists: (f: string) => boolean;
  onNotice?: (m: string) => void;
}) {
  const [sort, setSort] = useState<"lines" | "recent">("lines");
  const [handover, setHandover] = useState<string | null>(null);
  const people = useMemo(() => {
    if (!data) return [];
    const list = [...data.ghosts];
    return sort === "lines" ? list.sort((a, b) => b.linesAdded - a.linesAdded) : list.sort((a, b) => b.lastCommit.localeCompare(a.lastCommit));
  }, [data, sort]);

  if (error) return <p className="report-error" role="alert">{error}</p>;
  if (!data) return <Loading slug={slug} />;

  const start = Math.min(...data.ghosts.map((g) => Date.parse(g.firstCommit)));
  const end = Date.parse(data.headDate);
  const span = Math.max(1, end - start);
  const pos = (iso: string) => Math.min(100, Math.max(0, ((Date.parse(iso) - start) / span) * 100));
  const left = data.ghosts.filter((g) => g.departed).length;
  const years = [];
  for (let y = new Date(start).getUTCFullYear() + 1; y <= new Date(end).getUTCFullYear(); y++) years.push(y);
  const step = Math.ceil(years.length / 6);

  return (
    <div className="report">
      <header className="report-head">
        <h1>
          {left} of {plural(data.ghosts.length, "person", "people")} who wrote {slug} {left === 1 ? "is" : "are"} inactive
        </h1>
        <p>
          Each bar runs from someone&apos;s first commit to their last, on the repository&apos;s own timeline. Open a handover note to see what someone
          holds, why it was written, and who could take it over.
        </p>
        <WindowNote w={data.window} headDate={data.headDate} />
      </header>

      <div className="report-tools">
        <div className="seg" role="group" aria-label="Sort people">
          <button type="button" aria-pressed={sort === "lines"} onClick={() => setSort("lines")}>
            Most code written
          </button>
          <button type="button" aria-pressed={sort === "recent"} onClick={() => setSort("recent")}>
            Most recently active
          </button>
        </div>
      </div>

      <div className="people">
        <div className="people-axis" aria-hidden>
          <span />
          <span className="axis">
            {years
              .filter((_, i) => i % step === 0)
              .map((y) => (
                <i key={y} style={{ left: `${pos(`${y}-01-01T00:00:00Z`)}%` }}>
                  {y}
                </i>
              ))}
          </span>
          <span />
        </div>
        <ol>
          {people.map((g) => (
            <li key={g.name + g.firstCommit} className={`person${g.departed ? " is-gone" : ""}`}>
              <div className="person-who">
                <span className={`avatar${g.departed ? " is-gone" : ""}`} aria-hidden>
                  {initials(g.name)}
                </span>
                <div>
                  <p className="person-name">{g.name}</p>
                  <p className="person-meta">
                    {plural(g.commits, "commit")} · {plural(g.linesAdded, "line")} added
                  </p>
                  {!/opted out/i.test(g.name) && (
                    <button type="button" className="link person-handover" onClick={() => setHandover(g.name)}>
                      Handover note
                    </button>
                  )}
                </div>
              </div>
              <div className="person-track" title={`${monthYear(g.firstCommit)} to ${monthYear(g.lastCommit)}`}>
                <span className="person-bar" style={{ left: `${pos(g.firstCommit)}%`, width: `${Math.max(0.8, pos(g.lastCommit) - pos(g.firstCommit))}%` }} />
                <span className="sr-only">
                  Active {monthYear(g.firstCommit)} to {monthYear(g.lastCommit)}
                </span>
              </div>
              <div className="person-end">
                <span className={`status ${g.departed ? "is-gone" : "is-here"}`}>{g.departed ? "Inactive" : "Active"}</span>
                {(() => {
                  const top = g.topFiles.find((t) => exists(t.file));
                  return top ? (
                    <button type="button" className="link" onClick={() => onOpenFile(top.file)} title={`Open ${top.file}, the file this person wrote most of`}>
                      {top.file.slice(top.file.lastIndexOf("/") + 1)}
                    </button>
                  ) : null;
                })()}
              </div>
            </li>
          ))}
        </ol>
      </div>
      {handover && <HandoverDialog slug={slug} person={handover} onClose={() => setHandover(null)} onNotice={onNotice} />}
    </div>
  );
}

/* ---------------- Handover note ---------------- */

interface HandoverData {
  person: { name: string; firstCommit: string; lastCommit: string; commits: number; linesAdded: number; inactive: boolean };
  window: DataWindow;
  files: {
    file: string;
    share: number;
    lines: number;
    changes: { sha: string; date: string; subject: string; url: string; explained: boolean; refs: { number: number; title?: string; url: string; closing: boolean }[] }[];
  }[];
  gaps: string[];
  candidates: { name: string; share: number }[];
  unknowns: string[];
  markdown: string;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Handover spec, Req 3: a cited note built from history only, ready to copy or download. */
function HandoverDialog({ slug, person, onClose, onNotice }: { slug: string; person: string; onClose: () => void; onNotice?: (m: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<{ data?: HandoverData; error?: string }>({});

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    let live = true;
    fetch(`/api/handover?repo=${encodeURIComponent(slug)}&person=${encodeURIComponent(person)}`)
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as HandoverData & { error?: string };
        if (!res.ok) throw new Error(data.error ?? "The handover note could not be built.");
        if (live) setState({ data });
      })
      .catch((e: Error) => live && setState({ error: e.message }));
    return () => {
      live = false;
    };
  }, [slug, person]);

  const n = state.data;
  const download = () => {
    if (!n) return;
    const url = URL.createObjectURL(new Blob([n.markdown], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `handover-${person.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "note"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <dialog ref={ref} className="handover" aria-labelledby="handover-h" onClose={onClose} onCancel={onClose}>
      <header className="handover-head">
        <h2 id="handover-h">Handover note: {person}</h2>
        <button type="button" className="btn-quiet sm" onClick={() => ref.current?.close()}>
          Close
        </button>
      </header>
      <div className="handover-body" tabIndex={0} data-scroll-region>
        {state.error && (
          <p className="report-error" role="alert">
            {state.error}
          </p>
        )}
        {!n && !state.error && (
          <p className="why-msg" role="status">
            <span className="spinner" aria-hidden /> Reading {person}&apos;s commits and the issues behind them…
          </p>
        )}
        {n && (
          <>
            <p className="handover-lead">
              Committed from {monthYear(n.person.firstCommit)} to {monthYear(n.person.lastCommit)}: {plural(n.person.commits, "commit")},{" "}
              {plural(n.person.linesAdded, "line")} added. {n.person.inactive ? "Inactive." : "Still committing."} Built from history only, without a
              language model.
            </p>
            {n.files.length === 0 ? (
              <p>They don&apos;t hold most of any file today.</p>
            ) : (
              <section>
                <h3>Code they hold</h3>
                <ul className="handover-files">
                  {n.files.map((f) => (
                    <li key={f.file}>
                      <p className="handover-file">
                        <span className="mono">{f.file}</span> <span className="handover-share">{pct(f.share)} of the file</span>
                      </p>
                      {f.changes.length > 0 ? (
                        <ul className="handover-changes">
                          {f.changes.map((c) => (
                            <li key={c.sha}>
                              <a href={c.url} target="_blank" rel="noreferrer" className="mono">
                                {c.sha.slice(0, 7)}
                              </a>{" "}
                              {monthYear(c.date)}: &ldquo;{c.subject}&rdquo;
                              {c.refs.map((r) => (
                                <span key={r.number}>
                                  {", "}
                                  {r.closing ? "fixes " : ""}
                                  <a href={r.url} target="_blank" rel="noreferrer">
                                    #{r.number}
                                  </a>
                                  {r.title ? ` ${r.title}` : ""}
                                </span>
                              ))}
                              {!c.refs.length && c.explained ? " (explained in the commit message)" : ""}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="handover-gap">No change has a linked issue or written explanation. Ask about this file first.</p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section>
              <h3>Who could take it over</h3>
              {n.candidates.length ? (
                <ul>
                  {n.candidates.map((c) => (
                    <li key={c.name}>
                      <strong>{c.name}</strong> wrote {pct(c.share)} of these files and is still active. A candidate based on commits, not a confirmed
                      expert.
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No active contributor has written any of these files.</p>
              )}
            </section>
            <section>
              <h3>What this note can&apos;t know</h3>
              <ul>
                {n.unknowns.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
      {n && (
        <footer className="handover-foot">
          <button
            type="button"
            className="btn-amber"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(n.markdown);
                onNotice?.("Handover note copied as Markdown.");
              } catch {
                onNotice?.("Copying was blocked by the browser. Download it instead.");
              }
            }}
          >
            Copy as Markdown
          </button>
          <button type="button" className="btn-quiet" onClick={download}>
            Download .md
          </button>
        </footer>
      )}
    </dialog>
  );
}
