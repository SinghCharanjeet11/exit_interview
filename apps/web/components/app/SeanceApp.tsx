"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnswerCard } from "@/components/landing/SeanceFragment";
import { monthYear, shortDate, type DemoSeance } from "@/lib/demo";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const Planchette = dynamic(() => import("@/components/three/Planchette"), { ssr: false });

type View = "seance" | "haunted" | "ghosts";

interface RepoInfo {
  owner: string;
  repo: string;
  files: string[];
  head: { sha: string; date: string };
}
interface SeanceResult extends DemoSeance {
  rateLimited?: boolean;
}
interface HauntedData {
  headDate: string;
  ghosts: { name: string; firstCommit: string; lastCommit: string; commits: number; linesAdded: number; departed: boolean; topFiles: { file: string }[] }[];
  hauntedFiles: { file: string; departedShare: number; busFactor: number; authors: { name: string; share: number; departed: boolean }[] }[];
}

const NOISE: Record<string, string> = {
  formatting: "formatting",
  "whitespace-only": "whitespace",
  merge: "merge",
  "rename-or-move": "rename",
  "dependency-bump": "dependency bump",
  typo: "typo",
};

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status}).`);
  return data;
}

function pickStartFile(files: string[]) {
  const prefer = [/^lib\/index\.[jt]s$/, /^src\/index\.[jt]sx?$/, /^index\.[jt]s$/, /^src\/main\.[a-z]+$/, /^main\.[a-z]+$/, /\.(ts|js|py|go|rs|rb|java)$/];
  for (const re of prefer) {
    const f = files.find((x) => re.test(x));
    if (f) return f;
  }
  return files.find((f) => !/^\./.test(f) && !/\.(md|json|ya?ml|txt)$/i.test(f)) ?? files[0] ?? null;
}

export default function SeanceApp() {
  const router = useRouter();
  const params = useSearchParams();
  const reduced = useReducedMotion();

  const [repoInput, setRepoInput] = useState(params.get("repo") ?? "expressjs/cors");
  const [info, setInfo] = useState<RepoInfo | null>(null);
  const [repoState, setRepoState] = useState<"idle" | "loading" | "error">("idle");
  const [repoError, setRepoError] = useState("");
  const [filter, setFilter] = useState("");
  const [file, setFile] = useState<string | null>(null);
  const [lines, setLines] = useState<string[] | null>(null);
  const [fileError, setFileError] = useState("");
  const [line, setLine] = useState<number | null>(null);
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<SeanceResult | null>(null);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState("");
  const [view, setView] = useState<View>((params.get("view") === "haunted" ? "haunted" : "seance") as View);
  const [hauntedData, setHauntedData] = useState<HauntedData | null>(null);
  const [hauntedError, setHauntedError] = useState("");

  const slug = info ? `${info.owner}/${info.repo}` : null;

  const syncUrl = useCallback(
    (next: { repo?: string; file?: string | null; line?: number | null; view?: View }) => {
      const q = new URLSearchParams();
      const r = next.repo ?? slug;
      if (r) q.set("repo", r);
      const f = next.file === undefined ? file : next.file;
      if (f) q.set("file", f);
      const l = next.line === undefined ? line : next.line;
      if (l) q.set("line", String(l));
      const v = next.view ?? view;
      if (v !== "seance") q.set("view", v);
      router.replace(`/seance?${q.toString()}`, { scroll: false });
    },
    [router, slug, file, line, view],
  );

  const ask = useCallback(
    async (repo: string, f: string, n: number, q?: string) => {
      setAsking(true);
      setAskError("");
      setResult(null);
      try {
        setResult(
          await getJson<SeanceResult>("/api/seance", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ repo, file: f, line: n, question: q }),
          }),
        );
      } catch (e) {
        setAskError((e as Error).message);
      } finally {
        setAsking(false);
      }
    },
    [],
  );

  const openFile = useCallback(
    async (repo: string, f: string, n: number | null = null) => {
      setFile(f);
      setLines(null);
      setFileError("");
      setLine(n);
      setResult(null);
      setAskError("");
      try {
        const data = await getJson<{ lines: string[] }>(`/api/file?repo=${encodeURIComponent(repo)}&path=${encodeURIComponent(f)}`);
        setLines(data.lines);
        if (n && n <= data.lines.length) ask(repo, f, n);
      } catch (e) {
        setFileError((e as Error).message);
      }
    },
    [ask],
  );

  const loadRepo = useCallback(
    async (input: string, startFile?: string | null, startLine?: number | null) => {
      setRepoState("loading");
      setRepoError("");
      setInfo(null);
      setHauntedData(null);
      setFile(null);
      setLines(null);
      setResult(null);
      try {
        const data = await getJson<RepoInfo>(`/api/repo?repo=${encodeURIComponent(input.trim())}`);
        setInfo(data);
        setRepoState("idle");
        const repo = `${data.owner}/${data.repo}`;
        const f = startFile && data.files.includes(startFile) ? startFile : pickStartFile(data.files);
        if (f) openFile(repo, f, startFile === f ? (startLine ?? null) : null);
      } catch (e) {
        setRepoState("error");
        setRepoError((e as Error).message);
      }
    },
    [openFile],
  );

  // First load from the URL.
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    const l = Number(params.get("line"));
    loadRepo(params.get("repo") ?? "expressjs/cors", params.get("file"), Number.isInteger(l) && l > 0 ? l : null);
  }, [params, loadRepo]);

  useEffect(() => {
    if ((view === "haunted" || view === "ghosts") && slug && !hauntedData && !hauntedError) {
      getJson<HauntedData>(`/api/haunted?repo=${encodeURIComponent(slug)}`)
        .then(setHauntedData)
        .catch((e: Error) => setHauntedError(e.message));
    }
  }, [view, slug, hauntedData, hauntedError]);

  const shownFiles = useMemo(() => {
    if (!info) return [];
    const q = filter.trim().toLowerCase();
    return (q ? info.files.filter((f) => f.toLowerCase().includes(q)) : info.files).slice(0, 400);
  }, [info, filter]);

  // Planchette position over the selected line.
  const codeRef = useRef<HTMLDivElement>(null);
  const lineEls = useRef(new Map<number, HTMLButtonElement>());
  const [targetY, setTargetY] = useState(0);
  useLayoutEffect(() => {
    const measure = () => {
      const el = line ? lineEls.current.get(line) : null;
      setTargetY(el ? el.offsetTop + el.offsetHeight / 2 : 0);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [line, lines]);

  const selectLine = (n: number) => {
    if (!slug || !file) return;
    setLine(n);
    syncUrl({ line: n, view: "seance" });
    setView("seance");
    ask(slug, file, n, question || undefined);
  };

  const switchView = (v: View) => {
    setView(v);
    syncUrl({ view: v });
  };

  return (
    <div className="app">
      <header className="app-bar">
        <Link href="/" className="app-brand" aria-label="Exit Interview home">
          <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden>
            <path d="M16 27 C9 22 5 18 5 12.5 C5 9 7.5 6.5 10.5 6.5 C13 6.5 14.8 8 16 10 C17.2 8 19 6.5 21.5 6.5 C24.5 6.5 27 9 27 12.5 C27 18 23 22 16 27 Z" fill="#b11226" />
            <circle cx="16" cy="14.5" r="3.2" fill="#0a0a0a" />
          </svg>
          Exit Interview
        </Link>
        <form
          className="app-repo"
          onSubmit={(e) => {
            e.preventDefault();
            loadRepo(repoInput);
            const parsed = repoInput.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "");
            router.replace(`/seance?repo=${encodeURIComponent(parsed)}`, { scroll: false });
          }}
        >
          <label htmlFor="repo-input" className="sr-only">
            Public GitHub repository
          </label>
          <input id="repo-input" value={repoInput} onChange={(e) => setRepoInput(e.target.value)} spellCheck={false} autoComplete="off" />
          <button type="submit" disabled={repoState === "loading"}>
            {repoState === "loading" ? "Opening…" : "Open"}
          </button>
        </form>
        <nav className="app-tabs" aria-label="Views">
          {(["seance", "haunted", "ghosts"] as View[]).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => switchView(v)} disabled={!info}>
              {v === "seance" ? "Séance" : v === "haunted" ? "Haunted files" : "Ghosts"}
            </button>
          ))}
        </nav>
      </header>

      {repoState === "loading" && (
        <div className="app-state">
          <p className="app-state-title">Opening {repoInput.trim()}…</p>
          <p>The first visit clones the repository and reads its history. Large repositories take a minute.</p>
        </div>
      )}
      {repoState === "error" && (
        <div className="app-state" role="alert">
          <p className="app-state-title">That repository did not open.</p>
          <p>{repoError}</p>
        </div>
      )}

      {info && (
        <div className={`app-body view-${view}`}>
          <aside className="files" aria-label="Files">
            <div className="files-head">
              <p className="files-repo">
                {slug}
                <span>
                  {info.files.length} files · HEAD {info.head.sha.slice(0, 7)} · {shortDate(info.head.date)}
                </span>
              </p>
              <label htmlFor="file-filter" className="sr-only">
                Filter files
              </label>
              <input id="file-filter" placeholder="Filter files" value={filter} onChange={(e) => setFilter(e.target.value)} />
            </div>
            <ul className="files-list">
              {shownFiles.map((f) => (
                <li key={f}>
                  <button
                    type="button"
                    className={f === file ? "is-active" : undefined}
                    onClick={() => {
                      openFile(slug!, f);
                      syncUrl({ file: f, line: null, view: "seance" });
                      setView("seance");
                    }}
                    title={f}
                  >
                    <span className="files-dir">{f.includes("/") ? f.slice(0, f.lastIndexOf("/") + 1) : ""}</span>
                    {f.slice(f.lastIndexOf("/") + 1)}
                  </button>
                </li>
              ))}
              {shownFiles.length === 0 && <li className="files-empty">No file matches “{filter}”.</li>}
            </ul>
          </aside>

          {view === "seance" ? (
            <>
              <section className="viewer" aria-label={file ?? "Code"}>
                <div className="viewer-bar">
                  <span>{file ?? "No file open"}</span>
                  <span className="viewer-hint">{line ? `Line ${line} selected` : "Pick a line to ask why it exists"}</span>
                </div>
                {fileError && <p className="viewer-msg">{fileError}</p>}
                {!lines && !fileError && file && <p className="viewer-msg">Reading {file}…</p>}
                {lines && (
                  <div className="code app-code" ref={codeRef} role="listbox" aria-label={`Lines of ${file}`}>
                    {lines.slice(0, 4000).map((text, i) => {
                      const n = i + 1;
                      return (
                        <button
                          key={n}
                          type="button"
                          role="option"
                          aria-selected={n === line}
                          ref={(el) => {
                            if (el) lineEls.current.set(n, el);
                            else lineEls.current.delete(n);
                          }}
                          className={`ln${n === line ? " is-active" : ""}`}
                          onClick={() => selectLine(n)}
                        >
                          <span className="ln-no">{n}</span>
                          <code className="ln-code">{text || " "}</code>
                        </button>
                      );
                    })}
                    {targetY > 0 && <Planchette x={44} y={targetY} reduced={reduced} />}
                  </div>
                )}
              </section>

              <aside className="panel" aria-label="Séance">
                <form
                  className="ask"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (slug && file && line) ask(slug, file, line, question || undefined);
                  }}
                >
                  <label htmlFor="question">Your question</label>
                  <textarea
                    id="question"
                    rows={2}
                    placeholder="Why is this line written this way?"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                  />
                  <button type="submit" disabled={!line || asking}>
                    {asking ? "Listening…" : "Ask the ghost"}
                  </button>
                </form>

                {!line && <p className="panel-empty">Select a line in the code. The ghost answers from the commits, pull requests, reviews and issues behind it.</p>}
                {asking && <p className="panel-empty">Tracing line {line} through history and gathering evidence…</p>}
                {askError && (
                  <p className="panel-error" role="alert">
                    {askError}
                  </p>
                )}
                {result && (
                  <>
                    <AnswerCard seance={result} />
                    {result.rateLimited && (
                      <p className="panel-note">GitHub's rate limit was reached, so only commit evidence was used. Set GITHUB_TOKEN on the server for full answers.</p>
                    )}
                    <div className="trail">
                      <p className="trail-title">Evidence trail · {result.evidence.length}</p>
                      <ol>
                        {result.evidence.map((e) => (
                          <li key={e.id}>
                            <span className="cite cite-static">{e.id}</span>
                            <div>
                              <a href={e.url} target="_blank" rel="noreferrer">
                                {e.title ?? e.url.replace("https://github.com/", "")}
                              </a>
                              <p>
                                {e.kind.replace("-", " ")} by {e.author} · {shortDate(e.date)}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                    <div className="trail">
                      <p className="trail-title">History of line {result.line} · {result.history.length} commits</p>
                      <ol className="history">
                        {result.history.map((h) => (
                          <li key={h.sha} className={h.noise ? "is-noise" : undefined}>
                            <code>{h.sha.slice(0, 7)}</code>
                            <span className="history-subject">{h.subject}</span>
                            <span className="history-meta">{h.noise ? `skipped: ${NOISE[h.noiseReason ?? ""] ?? "noise"}` : monthYear(h.date)}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </>
                )}
              </aside>
            </>
          ) : (
            <section className="report" aria-label={view === "haunted" ? "Haunted files" : "Ghosts"}>
              {hauntedError && <p className="panel-error">{hauntedError}</p>}
              {!hauntedData && !hauntedError && <p className="panel-empty">Reading every commit in {slug}…</p>}
              {hauntedData && view === "haunted" && (
                <>
                  <h1 className="report-title">Haunted files in {slug}</h1>
                  <p className="report-lead">
                    {hauntedData.hauntedFiles.filter((f) => f.departedShare >= 0.5).length} of {hauntedData.hauntedFiles.length} files with at least 20 lines were
                    mostly written by people with no commit in the last 180 days before {shortDate(hauntedData.headDate)}.
                  </p>
                  <table className="report-table">
                    <thead>
                      <tr>
                        <th>File</th>
                        <th className="num">By departed</th>
                        <th className="num">Bus factor</th>
                        <th>Main authors</th>
                      </tr>
                    </thead>
                    <tbody>
                      {hauntedData.hauntedFiles.map((f) => (
                        <tr key={f.file}>
                          <td>
                            <button
                              type="button"
                              className="link-btn"
                              onClick={() => {
                                setView("seance");
                                openFile(slug!, f.file);
                                syncUrl({ file: f.file, line: null, view: "seance" });
                              }}
                            >
                              {f.file}
                            </button>
                          </td>
                          <td className="num">
                            <span className="meter" style={{ ["--v" as string]: f.departedShare }} />
                            {Math.round(f.departedShare * 100)}%
                          </td>
                          <td className="num">{f.busFactor}</td>
                          <td>
                            {f.authors.slice(0, 3).map((a, i) => (
                              <Fragment key={a.name}>
                                {i > 0 && ", "}
                                <span className={a.departed ? "gone" : undefined}>{a.name}</span>
                              </Fragment>
                            ))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
              {hauntedData && view === "ghosts" && (
                <>
                  <h1 className="report-title">Ghosts of {slug}</h1>
                  <p className="report-lead">
                    {hauntedData.ghosts.filter((g) => g.departed).length} of {hauntedData.ghosts.length} contributors have departed.
                  </p>
                  <table className="report-table">
                    <thead>
                      <tr>
                        <th>Contributor</th>
                        <th>Active</th>
                        <th className="num">Commits</th>
                        <th className="num">Lines added</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {hauntedData.ghosts.map((g) => (
                        <tr key={g.name + g.firstCommit}>
                          <td>{g.name}</td>
                          <td>
                            {monthYear(g.firstCommit)} – {monthYear(g.lastCommit)}
                          </td>
                          <td className="num">{g.commits.toLocaleString("en-GB")}</td>
                          <td className="num">{g.linesAdded.toLocaleString("en-GB")}</td>
                          <td>
                            <span className={`chip ${g.departed ? "chip-gone" : "chip-here"}`}>{g.departed ? "Departed" : "Still here"}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
