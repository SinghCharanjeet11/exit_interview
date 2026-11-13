"use client";

import { useMemo, useState } from "react";
import { monthYear, shortDate } from "@/lib/demo";
import { initials, plural, type RiskData } from "@/lib/app-types";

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
        <p>
          Files whose code was mostly written by people who have stopped contributing. &ldquo;Left&rdquo; means no commit in the 180 days before the latest
          one ({shortDate(data.headDate)}).
        </p>
      </header>

      <dl className="stats">
        <div>
          <dt>Files mostly written by people who left</dt>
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
          <dt>Contributors who have left</dt>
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
                <span className="sr-only"> written by people who left</span>
              </span>
              <span className={`bus${f.busFactor === 1 ? " is-one" : ""}`}>{f.busFactor === 1 ? "1 person" : `${f.busFactor} people`}</span>
              <span className="risk-people">
                {f.authors.slice(0, 4).map((a) => (
                  <span key={a.name} className={`avatar sm${a.departed ? " is-gone" : ""}`} title={`${a.name}: ${Math.round(a.share * 100)}% of lines${a.departed ? ", has left" : ""}`}>
                    {initials(a.name)}
                  </span>
                ))}
                <span className="risk-main">{f.authors[0]?.name}</span>
              </span>
            </button>
          </li>
        ))}
        {shown.length === 0 && <li className="report-empty">No file here is held by a single person.</li>}
      </ol>
      <p className="report-foot">
        Share = lines added by people who left ÷ all lines added to the file. One person = the fewest people who together wrote more than half the
        file.
      </p>
    </div>
  );
}

/* ---------------- People ---------------- */

export function PeopleView({ slug, data, error, onOpenFile, exists }: { slug: string; data: RiskData | null; error: string; onOpenFile: (f: string) => void; exists: (f: string) => boolean }) {
  const [sort, setSort] = useState<"lines" | "recent">("lines");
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
          {left} of {plural(data.ghosts.length, "person", "people")} who wrote {slug} have left
        </h1>
        <p>Each bar runs from someone&apos;s first commit to their last, on the repository&apos;s own timeline.</p>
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
                </div>
              </div>
              <div className="person-track" title={`${monthYear(g.firstCommit)} to ${monthYear(g.lastCommit)}`}>
                <span className="person-bar" style={{ left: `${pos(g.firstCommit)}%`, width: `${Math.max(0.8, pos(g.lastCommit) - pos(g.firstCommit))}%` }} />
                <span className="sr-only">
                  Active {monthYear(g.firstCommit)} to {monthYear(g.lastCommit)}
                </span>
              </div>
              <div className="person-end">
                <span className={`status ${g.departed ? "is-gone" : "is-here"}`}>{g.departed ? "Left" : "Active"}</span>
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
    </div>
  );
}
