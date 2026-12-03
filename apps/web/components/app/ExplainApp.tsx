"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AnswerPanel from "@/components/app/AnswerPanel";
import CodeView from "@/components/app/CodeView";
import FileTree from "@/components/app/FileTree";
import Opening from "@/components/app/Opening";
import ChangeView from "@/components/app/ChangeView";
import { PeopleView, RiskView } from "@/components/app/Reports";
import StartScreen from "@/components/app/StartScreen";
import { Mark } from "@/components/Mark";
import { shortDate } from "@/lib/demo";
import { plural, type ExplainResult, type OpenStages, type RepoInfo, type RiskData, type View } from "@/lib/app-types";
import RepoHistory from "@/components/app/RepoHistory";
import { clearHistory, forgetRepo, readHistory, rememberRepo, type Visit } from "@/lib/recent";
import { appTitle, appUrl } from "@/lib/app-url";
import ModeChip from "@/components/app/ModeChip";
import { planOpen } from "@/lib/open-link";

/** Longest range of lines one question may cover (matches MAX_RANGE in the engine). */
const MAX_RANGE = 80;

const TABS: { id: View; label: string; short: string }[] = [
  { id: "explain", label: "Explain a line", short: "Explain" },
  { id: "change", label: "Before you merge", short: "Merge check" },
  { id: "risk", label: "Knowledge at risk", short: "At risk" },
  { id: "people", label: "People", short: "People" },
];

const FRESH: OpenStages = { check: "active", sizeKb: null, clone: "todo", cached: false, files: "todo", count: null };

const VIEWS: View[] = ["explain", "change", "risk", "people"];
const asView = (v: string | null | undefined): View | undefined => (VIEWS.includes(v as View) ? (v as View) : undefined);

function normalise(input: string) {
  return input
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/\/+$/, "")
    .replace(/#\d+$/, "")
    .split("/")
    .slice(0, 2)
    .join("/");
}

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

export default function ExplainApp() {
  const router = useRouter();
  const params = useSearchParams();

  const [phase, setPhase] = useState<"start" | "opening" | "ready">(params.get("repo") ? "opening" : "start");
  const [trying, setTrying] = useState(params.get("repo") ?? "");
  const [stages, setStages] = useState<OpenStages>(FRESH);
  const [openError, setOpenError] = useState("");
  const [info, setInfo] = useState<RepoInfo | null>(null);

  const [view, setView] = useState<View>(asView(params.get("view")) ?? "explain");
  const [pr, setPr] = useState<number | null>(Number(params.get("pr")) || null);
  const [compare, setCompare] = useState<string | null>(params.get("compare"));
  const [end, setEnd] = useState<number | null>(null);
  const [file, setFile] = useState<string | null>(null);
  const [lines, setLines] = useState<string[] | null>(null);
  const [fileError, setFileError] = useState("");
  const [line, setLine] = useState<number | null>(null);
  const [result, setResult] = useState<ExplainResult | null>(null);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState("");
  const [risk, setRisk] = useState<RiskData | null>(null);
  const [riskError, setRiskError] = useState("");
  const [notice, setNotice] = useState("");
  const [pane, setPane] = useState<"files" | "code" | "answer">("code");
  const [switcher, setSwitcher] = useState(false);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [repoInput, setRepoInput] = useState("");

  const slug = info ? `${info.owner}/${info.repo}` : null;
  const filterRef = useRef<HTMLInputElement>(null);
  const askSeq = useRef(0);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 4200);
    return () => clearTimeout(id);
  }, [notice]);

  const syncUrl = useCallback(
    (next: { repo?: string; file?: string | null; line?: number | null; end?: number | null; view?: View; pr?: number | null; compare?: string | null }) => {
      router.replace(
        appUrl({
          repo: next.repo ?? slug,
          file: next.file === undefined ? file : next.file,
          line: next.line === undefined ? line : next.line,
          end: next.end === undefined ? end : next.end,
          view: next.view ?? view,
          pr: next.pr === undefined ? pr : next.pr,
          compare: next.compare === undefined ? compare : next.compare,
        }),
        { scroll: false },
      );
    },
    [router, slug, file, line, end, view, pr, compare],
  );

  const ask = useCallback(async (repo: string, f: string, n: number, question?: string, last?: number | null) => {
    const seq = ++askSeq.current;
    setAsking(true);
    setAskError("");
    setResult(null);
    try {
      const r = await getJson<ExplainResult>("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo, file: f, line: n, question, ...(last && last > n ? { endLine: last } : {}) }),
      });
      if (seq === askSeq.current) setResult(r);
    } catch (e) {
      if (seq === askSeq.current) setAskError((e as Error).message);
    } finally {
      if (seq === askSeq.current) setAsking(false);
    }
  }, []);

  const openFile = useCallback(
    async (repo: string, f: string, n: number | null = null, last: number | null = null) => {
      askSeq.current++;
      setFile(f);
      setLines(null);
      setFileError("");
      setLine(n);
      setEnd(n && last && last > n ? last : null);
      setResult(null);
      setAskError("");
      setAsking(false);
      try {
        const data = await getJson<{ lines: string[] }>(`/api/file?repo=${encodeURIComponent(repo)}&path=${encodeURIComponent(f)}`);
        setLines(data.lines);
        if (n && n <= data.lines.length) ask(repo, f, n, undefined, last && last <= data.lines.length ? last : null);
      } catch (e) {
        setFileError((e as Error).message);
      }
    },
    [ask],
  );

  const loadContributors = useCallback((repo: string) => {
    setRisk(null);
    setRiskError("");
    getJson<RiskData>(`/api/contributors?repo=${encodeURIComponent(repo)}`)
      .then(setRisk)
      .catch((e: Error) => setRiskError(e.message));
  }, []);

  const loadRepo = useCallback(
    async (
      input: string,
      startFile?: string | null,
      startLine?: number | null,
      startView?: View,
      startPr?: number | null,
      startEnd?: number | null,
      startCompare?: string | null,
    ) => {
      // Any GitHub link works here: repository, file and lines, pull request or comparison.
      const plan = planOpen(input);
      if (plan?.view === "change") {
        startView = "change";
        startPr = plan.pr ?? null;
        startCompare = plan.compare ?? null;
      }
      if (plan?.rest) {
        startLine = plan.line ?? null;
        startEnd = plan.end ?? null;
      }
      setPr(startPr ?? null);
      setCompare(startCompare ?? null);
      const wanted = plan?.repo ?? normalise(input);
      setTrying(wanted);
      setPhase("opening");
      setStages(FRESH);
      setOpenError("");
      setInfo(null);
      setFile(null);
      setLines(null);
      setResult(null);
      setSwitcher(false);

      let data: RepoInfo | null = null;
      try {
        const res = await fetch(`/api/repo?stream=1&repo=${encodeURIComponent(wanted)}`);
        if (!res.body || !(res.headers.get("content-type") ?? "").includes("ndjson")) throw new Error("no stream");
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf("\n")) >= 0) {
            const raw = buf.slice(0, nl);
            buf = buf.slice(nl + 1);
            if (!raw.trim()) continue;
            const ev = JSON.parse(raw) as { stage: string; done?: boolean; sizeKb?: number | null; cached?: boolean; count?: number; repo?: RepoInfo; error?: string };
            if (ev.stage === "error") throw Object.assign(new Error(ev.error), { user: true });
            if (ev.stage === "check" && ev.done) setStages((s) => ({ ...s, check: "done", sizeKb: ev.sizeKb ?? null, clone: "active" }));
            if (ev.stage === "clone" && !ev.done) setStages((s) => ({ ...s, check: "done", clone: "active", cached: !!ev.cached }));
            if (ev.stage === "clone" && ev.done) setStages((s) => ({ ...s, clone: "done", files: "active" }));
            if (ev.stage === "files") setStages((s) => ({ ...s, files: "done", count: ev.count ?? null }));
            if (ev.stage === "done" && ev.repo) data = ev.repo;
          }
        }
        if (!data) throw new Error("The server stopped before the repository was ready. Try again.");
      } catch (e) {
        const err = e as Error & { user?: boolean };
        if (!err.user && err.message === "no stream") {
          try {
            data = await getJson<RepoInfo>(`/api/repo?repo=${encodeURIComponent(wanted)}`);
          } catch (e2) {
            setOpenError((e2 as Error).message);
            return;
          }
        } else {
          setOpenError(err.message);
          return;
        }
      }

      const repo = `${data.owner}/${data.repo}`;
      setInfo(data);
      setPhase("ready");
      setVisits(rememberRepo(repo));
      setView(startView ?? "explain");
      if (plan?.rest) {
        // A file link: split "{ref}/{path}" against the clone and say if it points elsewhere.
        try {
          const r = await getJson<{ file: string; ref: string; atHead: boolean; existsAtHead: boolean }>(
            `/api/resolve?repo=${encodeURIComponent(repo)}&rest=${encodeURIComponent(plan.rest)}`,
          );
          if (r.existsAtHead) {
            startFile = r.file;
            if (!r.atHead) setNotice(`That link points at ${r.ref}. This shows ${r.file} on the default branch, so line numbers may differ.`);
          } else {
            setNotice(`${r.file} isn't on the default branch, so the repository opened instead.`);
            startLine = null;
          }
        } catch {
          setNotice("That file link couldn't be matched, so the repository opened instead.");
          startLine = null;
        }
      }
      const f = startFile && data.files.includes(startFile) ? startFile : pickStartFile(data.files);
      const l = startLine && startFile === f ? startLine : null;
      const e = l && startEnd && startEnd > l && startEnd - l < MAX_RANGE ? startEnd : null;
      router.replace(appUrl({ repo, file: f, line: l, end: e, view: startView, pr: startPr, compare: startCompare }), { scroll: false });
      // A link to a line is a question: on a phone, show the answer rather than the code.
      if (l) setPane("answer");
      if (f) openFile(repo, f, l, e);
      loadContributors(repo);
    },
    [openFile, loadContributors, router],
  );

  // First load from the URL.
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    setVisits(readHistory());
    const open = params.get("open");
    if (open) {
      loadRepo(open);
      return;
    }
    const repo = params.get("repo");
    if (!repo) return;
    const l = Number(params.get("line"));
    const p = Number(params.get("pr"));
    const e = Number(params.get("end"));
    loadRepo(
      repo,
      params.get("file"),
      Number.isInteger(l) && l > 0 ? l : null,
      asView(params.get("view")),
      Number.isInteger(p) && p > 0 ? p : null,
      Number.isInteger(e) && e > 0 ? e : null,
      params.get("compare"),
    );
  }, [params, loadRepo]);

  // A click outside the repository panel closes it.
  useEffect(() => {
    if (!switcher) return;
    const onDown = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".repo-switch")) setSwitcher(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [switcher]);

  // "/" jumps to the file search; Escape closes the repository switcher.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable;
      if (e.key === "/" && !typing && phase === "ready") {
        e.preventDefault();
        setView("explain");
        setPane("files");
        requestAnimationFrame(() => filterRef.current?.focus());
      }
      if (e.key === "Escape") setSwitcher(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  // The tab title follows what is on screen, also after clicks that only change the URL.
  useEffect(() => {
    if (phase === "opening") return; // the server already titled the page from its address
    const repo = slug;
    document.title = `${appTitle({ repo, file: view === "explain" ? file : null, line: view === "explain" ? line : null, end, view, pr, compare })} · Exit Interview`;
  }, [slug, phase, file, line, end, view, pr, compare]);

  const atRisk = useMemo(() => new Set((risk?.hauntedFiles ?? []).filter((f) => f.departedShare >= 0.5).map((f) => f.file)), [risk]);

  /** Click a line to ask about it; Shift-click another to ask about every line between them. */
  const pickLine = (n: number, extend = false) => {
    if (!slug || !file) return;
    let from = n;
    let to: number | null = null;
    if (extend && line && line !== n) {
      from = Math.min(line, n);
      to = Math.max(line, n);
      if (to - from + 1 > MAX_RANGE) {
        to = from + MAX_RANGE - 1;
        setNotice(`One question covers at most ${MAX_RANGE} lines, so the range stops at line ${to}.`);
      }
    }
    setLine(from);
    setEnd(to);
    setView("explain");
    setPane("answer");
    syncUrl({ line: from, end: to, view: "explain" });
    ask(slug, file, from, undefined, to);
  };

  const openFromList = (f: string) => {
    if (!slug) return;
    setView("explain");
    setPane("code");
    openFile(slug, f);
    syncUrl({ file: f, line: null, end: null, view: "explain" });
  };

  const switchView = (v: View) => {
    setView(v);
    syncUrl({ view: v });
  };

  /* ---------------- render ---------------- */

  const bar = (
    <header className="app-bar">
      <Link href="/" className="app-brand" aria-label="Exit Interview home">
        <Mark size={22} />
        <span>Exit Interview</span>
      </Link>

      {phase !== "start" && (
        <div className="repo-switch">
          <button type="button" className="repo-pill" aria-expanded={switcher} aria-haspopup="dialog" onClick={() => setSwitcher((s) => !s)}>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
              <path d="M3 2.5h7.5L13 5v8.5H3z M10.5 2.5V5H13" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
            <span className="mono">{slug ?? trying}</span>
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
              <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className="btn-quiet sm repo-new" aria-label="Open another repository" title="Open another repository" aria-expanded={switcher} onClick={() => setSwitcher((s) => !s)}>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
              <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <span>Open another repository</span>
          </button>
          {switcher && (
            <div className="repo-pop" role="dialog" aria-label="Open another repository">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (repoInput.trim()) loadRepo(repoInput);
                }}
              >
                <label htmlFor="repo-input">Open another public repository, or pick one from your history</label>
                <div className="repo-pop-row">
                  <input id="repo-input" autoFocus value={repoInput} onChange={(e) => setRepoInput(e.target.value)} placeholder="owner/name or GitHub URL" spellCheck={false} autoComplete="off" />
                  <button type="submit" className="btn-amber" disabled={!repoInput.trim()}>
                    Open
                  </button>
                </div>
              </form>
              <RepoHistory
                visits={visits}
                current={slug}
                filter={repoInput}
                limit={6}
                onOpen={(r) => loadRepo(r)}
                onForget={(r) => setVisits(forgetRepo(r))}
                onClear={() => setVisits(clearHistory())}
              />
              <button type="button" className="repo-pop-start" onClick={() => { setSwitcher(false); setPhase("start"); setInfo(null); router.replace("/app", { scroll: false }); }}>
                Back to the start screen
              </button>
            </div>
          )}
        </div>
      )}

      {phase === "ready" && (
        <nav className="views" aria-label="Views">
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-pressed={view === t.id} onClick={() => switchView(t.id)}>
              <span className="views-long">{t.label}</span>
              <span className="views-short">
                {t.short}
              </span>
              {t.id === "risk" && atRisk.size > 0 && <span className="views-count">{atRisk.size}</span>}
            </button>
          ))}
        </nav>
      )}

      <div className="app-bar-end">
        <ModeChip />
        {phase === "ready" && (
          <button
            type="button"
            className="btn-quiet sm"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                setNotice("Link copied. It opens exactly what you see.");
              } catch {
                setNotice("Copying was blocked by the browser. Copy the address bar instead.");
              }
            }}
          >
            Copy link
          </button>
        )}
        <Link href="/#story" className="app-help">
          How it works
        </Link>
      </div>
    </header>
  );

  const toast = (
    <p className={`toast${notice ? " is-on" : ""}`} role="status" aria-live="polite">
      {notice}
    </p>
  );

  if (phase === "start") {
    return (
      <div className="app is-start">
        {bar}
        <StartScreen onOpen={(r) => loadRepo(r)} />
        {toast}
      </div>
    );
  }

  if (phase === "opening" || !info || !slug) {
    return (
      <div className="app">
        {bar}
        <Opening slug={trying} stages={stages} error={openError} onRetry={() => loadRepo(trying)} onExample={() => loadRepo("expressjs/cors", "lib/index.js", 12)} />
        {toast}
      </div>
    );
  }

  const meta = `${plural(info.files.length, "file")} · last commit ${shortDate(info.head.date)}`;

  return (
    <div className={`app view-${view} pane-${pane}`}>
      {bar}
      {view === "explain" && (
        <nav className="panes" aria-label="Panels">
          {(["files", "code", "answer"] as const).map((p) => (
            <button key={p} type="button" aria-pressed={pane === p} onClick={() => setPane(p)}>
              {p === "files" ? "Files" : p === "code" ? "Code" : line ? `Line ${line}` : "Answer"}
            </button>
          ))}
        </nav>
      )}

      {view === "explain" ? (
        <div className="work">
          <FileTree ref={filterRef} slug={slug} meta={meta} files={info.files} active={file} atRisk={atRisk} onOpen={openFromList} />
          <section className="viewer" aria-label={file ?? "Code"}>
            <div className="viewer-bar">
              <p className="crumbs">
                {file ? (
                  <>
                    <span className="crumbs-dir">{file.includes("/") ? file.slice(0, file.lastIndexOf("/") + 1) : ""}</span>
                    <strong>{file.slice(file.lastIndexOf("/") + 1)}</strong>
                  </>
                ) : (
                  "No file open"
                )}
                {file && atRisk.has(file) && <span className="tag-risk">mostly written by inactive contributors</span>}
              </p>
              <p className="viewer-hint">
                {line ? (end ? `Lines ${line}–${end} selected` : `Line ${line} selected · Shift-click to add lines`) : "Click a line to ask why it exists"}
              </p>
            </div>
            {fileError && <p className="viewer-msg">{fileError}</p>}
            {!lines && !fileError && file && (
              <div className="viewer-loading" aria-label={`Reading ${file}`}>
                {Array.from({ length: 14 }, (_, i) => (
                  <i key={i} style={{ width: `${25 + ((i * 41) % 60)}%` }} />
                ))}
              </div>
            )}
            {lines && file && <CodeView file={file} lines={lines} line={line} end={end} onPick={pickLine} />}
          </section>
          <AnswerPanel
            slug={slug}
            file={file}
            lines={lines}
            line={line}
            end={end}
            asking={asking}
            result={result}
            error={askError}
            onPick={pickLine}
            onAsk={(q) => file && line && ask(slug, file, line, q, end)}
            onNotice={setNotice}
          />
        </div>
      ) : view === "change" ? (
        <div className="reports">
          <ChangeView
            key={slug}
            slug={slug}
            initialPr={pr}
            initialCompare={compare}
            onPr={(n) => {
              setPr(n);
              setCompare(null);
              syncUrl({ view: "change", pr: n, compare: null });
            }}
            onCompare={(c) => {
              setCompare(c);
              setPr(null);
              syncUrl({ view: "change", compare: c, pr: null });
            }}
            onNotice={setNotice}
          />
        </div>
      ) : (
        <div className="reports">
          {view === "risk" ? (
            <RiskView slug={slug} data={risk} error={riskError} onOpenFile={openFromList} />
          ) : (
            <PeopleView slug={slug} data={risk} error={riskError} onOpenFile={openFromList} exists={(f) => info.files.includes(f)} onNotice={setNotice} />
          )}
        </div>
      )}
      {toast}
    </div>
  );
}
