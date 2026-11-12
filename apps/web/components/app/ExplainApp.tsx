"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import AnswerCard from "@/components/app/AnswerCard";
import { Mark } from "@/components/site/Hero";
import { KIND_LABEL, monthYear, shortDate, type DemoAnswer } from "@/lib/demo";

type View = "explain" | "risk" | "people";

interface RepoInfo {
  owner: string;
  repo: string;
  files: string[];
  head: { sha: string; date: string };
}
interface ExplainResult extends DemoAnswer {
  rateLimited?: boolean;
}
interface RiskData {
  headDate: string;
  ghosts: { name: string; firstCommit: string; lastCommit: string; commits: number; linesAdded: number; departed: boolean; topFiles: { file: string }[] }[];
  hauntedFiles: { file: string; departedShare: number; busFactor: number; authors: { name: string; share: number; departed: boolean }[] }[];
}

const NOISE: Record<string, string> = {
  formatting: "formatting only",
  "whitespace-only": "whitespace only",
  merge: "merge commit",
  "rename-or-move": "file renamed or moved",
  "dependency-bump": "dependency bump",
  typo: "typo fix",
};

const TABS: { id: View; label: string; hint: string }[] = [
  { id: "explain", label: "Explain a line", hint: "Pick any line and get the reason it exists, with sources" },
  { id: "risk", label: "Knowledge at risk", hint: "Files mostly written by people who have stopped contributing" },
  { id: "people", label: "Contributors", hint: "Everyone who wrote this code, and who is still around" },
];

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

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* ---------------- The pipeline: what happens inside, step by step ---------------- */

type StepState = "todo" | "active" | "done";

function Pipeline({ line, file, asking, result }: { line: number | null; file: string | null; asking: boolean; result: ExplainResult | null }) {
  // The server runs trace → gather → answer in one request; while it works we walk the steps in that order.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!asking) {
      setTick(0);
      return;
    }
    const a = setTimeout(() => setTick(1), 900);
    const b = setTimeout(() => setTick(2), 2200);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [asking]);

  const kept = result ? result.history.filter((h) => !h.noise).length : 0;
  const skipped = result ? result.history.length - kept : 0;
  const cited = result ? new Set(result.answer.sentences.flatMap((s) => s.cites)).size : 0;
  const working = (i: number): StepState => (asking ? (tick === i - 2 ? "active" : tick > i - 2 ? "done" : "todo") : result ? "done" : "todo");

  const steps: { title: string; what: string; state: StepState; got?: string }[] = [
    {
      title: "Pick a line",
      what: "Click any line in the code.",
      state: line ? "done" : "active",
      got: line && file ? `Line ${line} of ${file.slice(file.lastIndexOf("/") + 1)}` : undefined,
    },
    {
      title: "Trace its history",
      what: "git log -L follows that one line back through every commit that changed it. Formatting-only commits are skipped.",
      state: working(2),
      got: result ? `${plural(result.history.length, "commit")} found${skipped ? `, ${skipped} skipped as noise` : ""}` : undefined,
    },
    {
      title: "Gather evidence",
      what: "Reads the pull requests, review threads and issues those commits point to, and numbers each source E1, E2…",
      state: working(3),
      got: result ? `${plural(result.evidence.length, "source")} collected` : undefined,
    },
    {
      title: "Write a cited answer",
      what: "Every sentence must cite a numbered source. Any sentence that can't is deleted before you see it.",
      state: working(4),
      got: result
        ? result.answer.silent
          ? "Nothing explains it yet, so it stays silent"
          : `${plural(result.answer.sentences.length, "sentence")} from ${plural(cited, "source")}${result.answer.removed ? `, ${result.answer.removed} unsupported removed` : ""}`
        : undefined,
    },
  ];

  return (
    <ol className="pipeline" aria-label="How Exit Interview answers">
      {steps.map((s, i) => (
        <li key={s.title} className={`pipe pipe-${s.state}`}>
          <span className="pipe-no" aria-hidden>
            {s.state === "done" ? (
              <svg viewBox="0 0 16 16" width="14" height="14">
                <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              i + 1
            )}
          </span>
          <div className="pipe-text">
            <p className="pipe-title">
              {s.title}
              <span className="sr-only"> ({s.state === "done" ? "done" : s.state === "active" ? "in progress" : "waiting"})</span>
            </p>
            <p className="pipe-got">{s.got ?? (s.state === "active" && i > 0 ? "Working…" : s.what)}</p>
          </div>
          <span className="pipe-tip" role="tooltip">
            {s.what}
          </span>
        </li>
      ))}
    </ol>
  );
}

/* ---------------- The app ---------------- */

export default function ExplainApp() {
  const router = useRouter();
  const params = useSearchParams();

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
  const [result, setResult] = useState<ExplainResult | null>(null);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState("");
  const [view, setView] = useState<View>((["risk", "people"].includes(params.get("view") ?? "") ? params.get("view") : "explain") as View);
  const [riskData, setRiskData] = useState<RiskData | null>(null);
  const [riskError, setRiskError] = useState("");
  const [notice, setNotice] = useState("");

  const slug = info ? `${info.owner}/${info.repo}` : null;

  // The success note fades out on its own.
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(id);
  }, [notice]);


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
      if (v !== "explain") q.set("view", v);
      router.replace(`/app?${q.toString()}`, { scroll: false });
    },
    [router, slug, file, line, view],
  );

  const ask = useCallback(async (repo: string, f: string, n: number, q?: string) => {
    setAsking(true);
    setAskError("");
    setResult(null);
    try {
      setResult(
        await getJson<ExplainResult>("/api/explain", {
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
  }, []);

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
      setRiskData(null);
      setRiskError("");
      setFile(null);
      setLines(null);
      setResult(null);
      try {
        const data = await getJson<RepoInfo>(`/api/repo?repo=${encodeURIComponent(input.trim())}`);
        setInfo(data);
        setRepoState("idle");
        const repo = `${data.owner}/${data.repo}`;
        setNotice(`Opened ${repo} · ${data.files.length} files`);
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
    if ((view === "risk" || view === "people") && slug && !riskData && !riskError) {
      getJson<RiskData>(`/api/contributors?repo=${encodeURIComponent(slug)}`)
        .then(setRiskData)
        .catch((e: Error) => setRiskError(e.message));
    }
  }, [view, slug, riskData, riskError]);

  const shownFiles = useMemo(() => {
    if (!info) return [];
    const q = filter.trim().toLowerCase();
    return (q ? info.files.filter((f) => f.toLowerCase().includes(q)) : info.files).slice(0, 400);
  }, [info, filter]);

  // Keep the selected line in view when a file opens at a line.
  const lineEls = useRef(new Map<number, HTMLButtonElement>());
  useEffect(() => {
    if (line) lineEls.current.get(line)?.scrollIntoView({ block: "center" });
  }, [lines]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectLine = (n: number) => {
    if (!slug || !file) return;
    setLine(n);
    syncUrl({ line: n, view: "explain" });
    setView("explain");
    ask(slug, file, n, question || undefined);
  };

  const switchView = (v: View) => {
    setView(v);
    syncUrl({ view: v });
  };

  const writer = result?.history.find((h) => !h.noise);

  return (
    <div className="app">
      <header className="app-bar">
        <Link href="/" className="app-brand" aria-label="Exit Interview home">
          <Mark size={24} />
          Exit Interview
        </Link>
        <form
          className="app-repo"
          onSubmit={(e) => {
            e.preventDefault();
            loadRepo(repoInput);
            const parsed = repoInput.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "");
            router.replace(`/app?repo=${encodeURIComponent(parsed)}`, { scroll: false });
          }}
        >
          <label htmlFor="repo-input" className="app-repo-label">
            Repository
          </label>
          <input id="repo-input" value={repoInput} onChange={(e) => setRepoInput(e.target.value)} spellCheck={false} autoComplete="off" placeholder="owner/name or a GitHub URL" />
          <button type="submit" disabled={repoState === "loading"}>
            {repoState === "loading" ? "Opening…" : "Open"}
          </button>
        </form>
        <nav className="app-tabs" aria-label="Views">
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-pressed={view === t.id} onClick={() => switchView(t.id)} disabled={!info} title={t.hint}>
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <p className={`app-notice${notice ? " is-on" : ""}`} role="status" aria-live="polite">
        {notice}
      </p>

      {repoState === "loading" && (
        <div className="app-state">
          <p className="app-state-title">Opening {repoInput.trim()}…</p>
          <p>The first visit clones the repository and reads its history. Large repositories take a minute; after that it is instant.</p>
        </div>
      )}
      {repoState === "error" && (
        <div className="app-state" role="alert">
          <p className="app-state-title">That repository did not open.</p>
          <p>{repoError}</p>
          <p>Use a public GitHub repository, written as owner/name (for example expressjs/cors) or as its URL.</p>
        </div>
      )}

      {info && view === "explain" && <Pipeline line={line} file={file} asking={asking} result={result} />}

      {info && (
        <div className={`app-body view-${view}`}>
          <aside className="files" aria-label="Files">
            <div className="files-head">
              <p className="files-repo">
                {slug}
                <span>
                  {plural(info.files.length, "file")} · latest commit {info.head.sha.slice(0, 7)}, {shortDate(info.head.date)}
                </span>
              </p>
              <label htmlFor="file-filter" className="sr-only">
                Filter files
              </label>
              <input id="file-filter" placeholder="Find a file" value={filter} onChange={(e) => setFilter(e.target.value)} />
            </div>
            <ul className="files-list">
              {shownFiles.map((f) => (
                <li key={f}>
                  <button
                    type="button"
                    className={f === file ? "is-active" : undefined}
                    onClick={() => {
                      openFile(slug!, f);
                      syncUrl({ file: f, line: null, view: "explain" });
                      setView("explain");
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

          {view === "explain" ? (
            <>
              <section className="viewer" aria-label={file ?? "Code"}>
                <div className="viewer-bar">
                  <span className="viewer-file">{file ?? "No file open"}</span>
                  <span className="viewer-hint">{line ? `Line ${line} selected` : "Click a line to ask why it exists"}</span>
                </div>
                {fileError && <p className="viewer-msg">{fileError}</p>}
                {!lines && !fileError && file && <p className="viewer-msg">Reading {file}…</p>}
                {lines && (
                  <div className="code app-code" role="listbox" aria-label={`Lines of ${file}`}>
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
                          <span className="ln-ask" aria-hidden>
                            Why?
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              <aside className="panel" aria-label="Explanation">
                {!line && !asking && (
                  <div className="panel-intro">
                    <p className="panel-big">Click a line in the code.</p>
                    <p>
                      Exit Interview follows that line back through its history, reads the pull requests, reviews and issues behind it, and tells you
                      why it was written. Every sentence links to the source it came from, so you can check it yourself.
                    </p>
                    <p className="panel-small">Nothing is guessed: if the history doesn&apos;t explain a line, it says so.</p>
                  </div>
                )}

                {asking && (
                  <div className="panel-intro" aria-live="polite">
                    <p className="panel-big">Reading the history of line {line}…</p>
                    <p>Following the line through every commit, then fetching the pull requests and issues they mention. This takes a few seconds the first time.</p>
                  </div>
                )}

                {askError && (
                  <p className="panel-error" role="alert">
                    {askError}
                  </p>
                )}

                {result && (
                  <>
                    <section className="block">
                      <h2 className="block-title">Why line {result.line} exists</h2>
                      {writer && (
                        <p className="block-lead">
                          Written by <strong>{writer.author}</strong> in {monthYear(writer.date)}: “{writer.subject}”
                        </p>
                      )}
                      <AnswerCard result={result} compact />
                      {result.rateLimited && (
                        <p className="panel-note">GitHub&apos;s rate limit was reached, so only commit messages were used. Set GITHUB_TOKEN on the server for full answers.</p>
                      )}
                    </section>

                    {/* A specific question only changes the answer when a model writes it. */}
                    {result.mode === "model" ? (
                      <form
                        className="ask"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (slug && file && line) ask(slug, file, line, question || undefined);
                        }}
                      >
                        <label htmlFor="question">Ask something specific about this line</label>
                        <div className="ask-row">
                          <input id="question" placeholder="e.g. Why 204 and not 200?" value={question} onChange={(e) => setQuestion(e.target.value)} />
                          <button type="submit" disabled={!line || asking}>
                            Ask
                          </button>
                        </div>
                      </form>
                    ) : (
                      <p className="block-help">Follow-up questions need a language model on the server. This answer was built from the history alone.</p>
                    )}

                    <section className="block">
                      <h2 className="block-title">Sources it read · {result.evidence.length}</h2>
                      <p className="block-help">The numbered sources the answer is allowed to quote. Open any of them on GitHub.</p>
                      <ol className="sources">
                        {result.evidence.map((e) => (
                          <li key={e.id}>
                            <span className="cite cite-static">{e.id}</span>
                            <div>
                              <a href={e.url} target="_blank" rel="noreferrer">
                                {e.title ?? e.url.replace("https://github.com/", "")}
                              </a>
                              <p>
                                {KIND_LABEL[e.kind]} by {e.author} · {shortDate(e.date)}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </section>

                    <section className="block">
                      <h2 className="block-title">Every commit that changed this line · {result.history.length}</h2>
                      <p className="block-help">Newest first. Crossed-out commits only reformatted the line, so they are not treated as the reason it exists.</p>
                      <ol className="history">
                        {result.history.map((h) => (
                          <li key={h.sha} className={h.noise ? "is-noise" : undefined}>
                            <code>{h.sha.slice(0, 7)}</code>
                            <span className="history-subject">{h.subject}</span>
                            <span className="history-meta">{h.noise ? (NOISE[h.noiseReason ?? ""] ?? "skipped") : `${h.author.split(" ")[0]} · ${monthYear(h.date)}`}</span>
                          </li>
                        ))}
                      </ol>
                    </section>
                  </>
                )}
              </aside>
            </>
          ) : (
            <section className="report" aria-label={view === "risk" ? "Knowledge at risk" : "Contributors"}>
              {riskError && <p className="panel-error">{riskError}</p>}
              {!riskData && !riskError && (
                <div className="app-state">
                  <p className="app-state-title">Reading every commit in {slug}…</p>
                  <p>Counting who wrote each line that is still in the code today.</p>
                </div>
              )}
              {riskData && view === "risk" && (
                <>
                  <h1 className="report-title">
                    {riskData.hauntedFiles.filter((f) => f.departedShare >= 0.5).length} of {riskData.hauntedFiles.length} files in {slug} were mostly written by
                    people who have left.
                  </h1>
                  <dl className="report-key">
                    <div>
                      <dt>Has left</dt>
                      <dd>No commit in the 180 days before the latest commit ({shortDate(riskData.headDate)}).</dd>
                    </div>
                    <div>
                      <dt>Written by people who left</dt>
                      <dd>Share of the file&apos;s lines added by those people.</dd>
                    </div>
                    <div>
                      <dt>Bus factor</dt>
                      <dd>The fewest people who together wrote more than half the file. 1 means one person holds most of it.</dd>
                    </div>
                  </dl>
                  <div className="table-wrap">
                    <table className="report-table">
                      <thead>
                        <tr>
                          <th>File</th>
                          <th>Written by people who left</th>
                          <th className="num">Bus factor</th>
                          <th>Main authors</th>
                        </tr>
                      </thead>
                      <tbody>
                        {riskData.hauntedFiles.map((f) => (
                          <tr key={f.file}>
                            <td>
                              <button
                                type="button"
                                className="link-btn"
                                title="Open this file and explain its lines"
                                onClick={() => {
                                  setView("explain");
                                  openFile(slug!, f.file);
                                  syncUrl({ file: f.file, line: null, view: "explain" });
                                }}
                              >
                                {f.file}
                              </button>
                            </td>
                            <td>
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
                  </div>
                  <p className="block-help">Names in lavender have left. Click a file to open it and ask about its lines.</p>
                </>
              )}
              {riskData && view === "people" && (
                <>
                  <h1 className="report-title">
                    {riskData.ghosts.filter((g) => g.departed).length} of {riskData.ghosts.length} people who wrote {slug} have left.
                  </h1>
                  <p className="block-help">“Left” means no commit in the 180 days before the latest commit ({shortDate(riskData.headDate)}).</p>
                  <div className="table-wrap">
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
                        {riskData.ghosts.map((g) => (
                          <tr key={g.name + g.firstCommit}>
                            <td>{g.name}</td>
                            <td>
                              {monthYear(g.firstCommit)} – {monthYear(g.lastCommit)}
                            </td>
                            <td className="num">{g.commits.toLocaleString("en-GB")}</td>
                            <td className="num">{g.linesAdded.toLocaleString("en-GB")}</td>
                            <td>
                              <span className={`chip ${g.departed ? "chip-gone" : "chip-here"}`}>{g.departed ? "Left" : "Active"}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
