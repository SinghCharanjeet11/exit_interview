"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ListenButton from "@/components/ListenButton";
import RichText from "@/components/RichText";
import { useSpeech } from "@/lib/use-speech";
import { mdFence, mdRef, mdText } from "@exit-interview/core/markdown";
import { monthYear, shortDate } from "@/lib/demo";
import {
  EVIDENCE_LABEL,
  PRIORITY_LABEL,
  plural,
  type ChangeFindingData,
  type ChangeReportData,
  type ExplainResult,
  type PullSummary,
} from "@/lib/app-types";

/** Pull requests in the example repository that are worth trying first. */
const SUGGESTED: Record<string, { number: number; what: string }[]> = {
  "expressjs/cors": [
    {
      number: 35,
      what: "Rewrites how headers are applied. Two warnings: the non-Express fix for issue #33 and the Vary header from #30.",
    },
    {
      number: 39,
      what: "Changes the wildcard origin check that issue #33 depended on.",
    },
  ],
};

type StageKey = "clone" | "fetch" | "diff" | "trace" | "reasons";
const STAGES: { key: StageKey; label: string }[] = [
  { key: "clone", label: "Opening the repository" },
  { key: "fetch", label: "Fetching the change" },
  { key: "diff", label: "Finding the lines it removes or rewrites" },
  { key: "trace", label: "Tracing each line back to the commit that wrote it" },
  { key: "reasons", label: "Reading the issues and pull requests behind them" },
];

type Target = { pr: number } | { compare: string };

/** "#35", "35", a pull request link, "main...feature" or a compare link. */
function parseTarget(input: string): Target | null {
  const t = input.trim();
  const cmp = t.match(/\/compare\/([^?#\s]+)/i)?.[1] ?? (/^[^\s#/][^\s]*\.\.\.?[^\s]+$/.test(t) ? t : null);
  if (cmp) {
    const m = /^(.+?)\.\.\.?(.+)$/.exec(decodeURIComponent(cmp));
    return m ? { compare: `${m[1]}...${m[2]}` } : null;
  }
  const m = t.match(/(?:\/pull\/|#|^)(\d+)(?:\D|$)/);
  const n = m ? Number(m[1]) : NaN;
  return Number.isSafeInteger(n) && n > 0 ? { pr: n } : null;
}

const label = (r: ChangeReportData) => (r.compare ? r.compare : `#${r.number}`);

const lineRanges = (lines: number[]) => {
  const out: string[] = [];
  for (let i = 0; i < lines.length; ) {
    let j = i;
    while (j + 1 < lines.length && lines[j + 1] === lines[j]! + 1) j++;
    out.push(i === j ? `${lines[i]}` : `${lines[i]}–${lines[j]}`);
    i = j + 1;
  }
  return out.join(", ");
};

function findingMarkdown(slug: string, f: ChangeFindingData) {
  // Headlines quote commit subjects, issue titles and names: escaped so a paste can't ping or link.
  const links = [mdRef(f.commit.sha.slice(0, 7), f.commit.url), ...f.refs.slice(0, 3).map((r) => mdRef(`#${r.number}`, r.url))].join(" · ");
  const loc = f.locations[0];
  const code = loc ? mdFence(loc.text.slice(0, 6)) : [];
  return [
    `**${PRIORITY_LABEL[f.priority]} · ${EVIDENCE_LABEL[f.evidence]}.** ${mdText(f.headline)} ${links}`,
    ...(f.signals.length ? [`Why it fired: ${f.signals.map((s) => s.label).join("; ")}.`] : []),
    ...(f.actions.length ? [`Before merging: ${f.actions.join(" ")}`] : []),
    ...code,
    "",
    `_From the history of ${slug}, checked by Exit Interview. Advice, not a prediction._`,
  ].join("\n");
}

function reportMarkdown(r: ChangeReportData) {
  const doc = r.findings.filter((f) => f.documented);
  const out = [`### Before you merge ${label(r)}`, ""];
  if (!doc.length) {
    out.push(
      `**No historical warning found.** None of the ${plural(r.checkedLines, "removed line")} checked was written for a documented reason. ` +
        "That doesn't mean the change is safe: it means history gives no reason to stop.",
    );
  } else {
    out.push("This change removes or rewrites lines that history says were written on purpose:", "");
    for (const f of doc) {
      const links = [mdRef(f.commit.sha.slice(0, 7), f.commit.url), ...f.refs.slice(0, 3).map((x) => mdRef(`#${x.number}`, x.url))].join(" · ");
      out.push(`- **${PRIORITY_LABEL[f.priority]} · ${EVIDENCE_LABEL[f.evidence]}.** ${mdText(f.headline)} ${links}`);
      if (f.signals.length) out.push(`  - Why it fired: ${f.signals.map((s) => s.label).join("; ")}.`);
      if (f.actions.length) out.push(`  - Before merging: ${f.actions.join(" ")}`);
      if (f.unknowns.length) out.push(`  - Not known: ${f.unknowns[0]}`);
    }
  }
  out.push("", `_${coverageNotes(r).join(" · ")}._`);
  out.push(
    "",
    `_Exit Interview reads public git and GitHub history. Priority and evidence come from fixed rules${r.policy ? ` (policy ${r.policy})` : ""}; warnings are advice, not predictions._`,
  );
  return out.join("\n");
}

function coverageNotes(r: ChangeReportData): string[] {
  const c = r.coverage;
  const notes = [`${plural(r.checkedLines, "removed line")} traced${c ? ` in ${plural(c.files, "file")}` : ""}`];
  if (r.quiet) notes.push(`${r.quiet} with no documented reason`);
  if (c?.skipped.limit) notes.push(`${c.skipped.limit} over the limit, not checked`);
  if (c?.skipped.tooLarge) notes.push(`${c.skipped.tooLarge} in files too large to trace`);
  if (c?.skipped.traceFailed) notes.push(`${c.skipped.traceFailed} could not be traced`);
  if (!c && r.skippedLines) notes.push(`${r.skippedLines} over the limit`);
  if (r.ignoredLines) notes.push(`${r.ignoredLines} blank, punctuation or generated`);
  return notes;
}

function Why({ slug, base, file, line }: { slug: string; base: string; file: string; line: number }) {
  const [state, setState] = useState<{ result?: ExplainResult; error?: string }>({});
  const speech = useSpeech(state.result);
  useEffect(() => {
    let live = true;
    fetch("/api/explain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repo: slug, file, line, rev: base }),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as ExplainResult & { error?: string };
        if (!res.ok) throw new Error(data.error ?? "The explanation could not be loaded.");
        if (live) setState({ result: data });
      })
      .catch((e: Error) => live && setState({ error: e.message }));
    return () => {
      live = false;
    };
  }, [slug, base, file, line]);

  if (state.error)
    return (
      <p className="why-msg" role="alert">
        {state.error}
      </p>
    );
  if (!state.result)
    return (
      <p className="why-msg" role="status">
        <span className="spinner" aria-hidden /> Reading the commits, pull requests and issues behind line {line}…
      </p>
    );
  const r = state.result;
  const byId = new Map(r.evidence.map((e) => [e.id, e]));
  if (r.answer.silent) return <p className="why-msg">The history doesn&apos;t explain this line beyond the commit above.</p>;
  return (
    <>
      <ol className="why-sentences">
        {r.answer.sentences.map((s, i) => (
          <li key={i} className={speech.current === i ? "is-speaking" : undefined}>
            {s.kind === "interpretation" && <span className="interp">Interpretation</span>}
            <RichText text={s.text} />{" "}
            {s.cites.map((c) => {
              const e = byId.get(c);
              return e ? (
                <a key={c} className={`cite${speech.current === i ? " is-lit" : ""}`} href={e.url} target="_blank" rel="noreferrer" title={e.title ?? e.url}>
                  {c}
                </a>
              ) : null;
            })}
          </li>
        ))}
      </ol>
      <div className="why-foot">
        <ListenButton speech={speech} sentences={r.answer.sentences.map((s) => s.text)} label="Listen to the story" />
      </div>
    </>
  );
}

const VERDICTS = [
  { id: "useful", label: "Useful" },
  { id: "noisy", label: "Noisy" },
  { id: "incorrect", label: "Incorrect" },
  { id: "missing", label: "Missing context" },
] as const;

/** Range-and-compare spec, Req 3: one click of feedback per warning, stored without who sent it. */
function Feedback({ slug, report, f }: { slug: string; report: ChangeReportData; f: ChangeFindingData }) {
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState("");
  const send = async (verdict: string) => {
    setError("");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo: slug, target: label(report), commit: f.commit.sha, policy: report.policy ?? "", verdict }),
      });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Feedback couldn't be saved.");
      setSent(verdict);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  if (sent)
    return (
      <p className="feedback-done" role="status">
        Thanks. Saved as &ldquo;{VERDICTS.find((v) => v.id === sent)?.label}&rdquo;, without your address or any code.{" "}
        <a href="/privacy#feedback">What is kept</a>
      </p>
    );
  return (
    <div className="feedback" role="group" aria-label="Was this warning right?">
      <span className="feedback-q">Was this warning right?</span>
      {VERDICTS.map((v) => (
        <button key={v.id} type="button" className="btn-quiet xs" onClick={() => send(v.id)}>
          {v.label}
        </button>
      ))}
      {error && (
        <span className="feedback-err" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

function Finding({ slug, report, f, onNotice }: { slug: string; report: ChangeReportData; f: ChangeFindingData; onNotice: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const speech = useSpeech(f.commit.sha);
  const first = f.locations[0]!;
  return (
    <li className={`finding area-${f.area} prio-${f.priority}`}>
      <p className={`finding-headline${speech.speaking ? " is-speaking" : ""}`}>
        <RichText text={f.headline} />
      </p>
      <p className="finding-labels">
        <span className={`badge p-${f.priority}`} title={f.priorityReason}>
          {PRIORITY_LABEL[f.priority]}
        </span>
        <span className={`badge q-${f.evidence}`} title={f.evidenceReason}>
          {EVIDENCE_LABEL[f.evidence]}
        </span>
        <span className="finding-reason">{f.priorityReason}</span>
      </p>
      {f.locations.map((loc) => (
        <figure key={loc.file} className="finding-code">
          <figcaption>
            <span className="mono">{loc.file}</span>
            <span>
              {loc.lines.length === 1 ? "line" : "lines"} {lineRanges(loc.lines)} · {loc.replaced ? "rewritten" : "removed"}
              {loc.area !== "code" ? ` · ${loc.area}` : ""}
            </span>
          </figcaption>
          <pre tabIndex={0} data-scroll-region aria-label={`Removed lines from ${loc.file}`}>
            {loc.text.slice(0, 8).map((t, i) => (
              <span key={i} className="removed-line">
                <span className="removed-no" aria-hidden>
                  {loc.lines[i]}
                </span>
                <span className="removed-mark" aria-hidden>
                  −
                </span>
                <code>{t || " "}</code>
              </span>
            ))}
            {loc.text.length > 8 && <span className="removed-more">and {plural(loc.text.length - 8, "more line")}</span>}
          </pre>
        </figure>
      ))}
      <div className="finding-links">
        <a href={f.commit.url} target="_blank" rel="noreferrer" className="chip">
          <span className="mono">{f.commit.sha.slice(0, 7)}</span> {f.commit.author} · {monthYear(f.commit.date)}
        </a>
        {f.refs.slice(0, 3).map((r) => (
          <a key={r.number} href={r.url} target="_blank" rel="noreferrer" className={`chip ref-${r.kind}`}>
            <span className="mono">#{r.number}</span> {r.title ?? (r.kind === "pull-request" ? "pull request" : "issue")}
          </a>
        ))}
      </div>
      <div className="finding-detail">
        {f.signals.length > 0 && (
          <section>
            <h3>Why it fired</h3>
            <ul>
              {f.signals.map((s) => (
                <li key={s.type + s.label}>
                  {s.urls[0] ? (
                    <a href={s.urls[0]} target="_blank" rel="noreferrer">
                      {s.label}
                    </a>
                  ) : (
                    <strong>{s.label}</strong>
                  )}
                  . {s.detail}
                </li>
              ))}
            </ul>
          </section>
        )}
        {f.actions.length > 0 && (
          <section>
            <h3>Before merging</h3>
            <ul>
              {f.actions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </section>
        )}
        {f.unknowns.length > 0 && (
          <section>
            <h3>Not known</h3>
            <ul>
              {f.unknowns.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <div className="finding-actions">
        <ListenButton speech={speech} sentences={[`${PRIORITY_LABEL[f.priority]}. ${f.headline}`]} label="Listen" />
        <button type="button" className="btn-quiet sm" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Hide the full story" : `Why was line ${first.lines[0]} written?`}
        </button>
        <button
          type="button"
          className="btn-quiet sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(findingMarkdown(slug, f));
              onNotice("Copied as a review comment. Paste it on the pull request.");
            } catch {
              onNotice("Copying was blocked by the browser.");
            }
          }}
        >
          Copy as review comment
        </button>
      </div>
      {open && (
        <div className="why">
          <Why slug={slug} base={report.base} file={first.file} line={first.lines[0]!} />
        </div>
      )}
      <Feedback slug={slug} report={report} f={f} />
    </li>
  );
}

/** "Before you merge": paste a pull request or a comparison, see the removed lines that were written on purpose. */
export default function ChangeView({
  slug,
  initialPr,
  initialCompare,
  onPr,
  onCompare,
  onNotice,
}: {
  slug: string;
  initialPr: number | null;
  initialCompare?: string | null;
  onPr: (n: number | null) => void;
  onCompare?: (c: string) => void;
  onNotice: (m: string) => void;
}) {
  const [input, setInput] = useState(initialCompare ?? (initialPr ? `#${initialPr}` : ""));
  const [pulls, setPulls] = useState<PullSummary[] | null>(null);
  const [stage, setStage] = useState<{ key: StageKey; detail?: string } | null>(null);
  const [details, setDetails] = useState<Partial<Record<StageKey, string>>>({});
  const [report, setReport] = useState<ChangeReportData | null>(null);
  const [error, setError] = useState("");
  const seq = useRef(0);

  useEffect(() => {
    let live = true;
    setPulls(null);
    fetch(`/api/pulls?repo=${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((d: { pulls?: PullSummary[] }) => live && setPulls(d.pulls ?? []))
      .catch(() => live && setPulls([]));
    return () => {
      live = false;
    };
  }, [slug]);

  const run = useCallback(
    async (target: Target) => {
      const mine = ++seq.current;
      setInput("pr" in target ? `#${target.pr}` : target.compare);
      setReport(null);
      setError("");
      setDetails({});
      setStage({ key: "clone" });
      if ("pr" in target) onPr(target.pr);
      else onCompare?.(target.compare);
      try {
        const res = await fetch("/api/check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify("pr" in target ? { repo: slug, pr: target.pr } : { repo: slug, compare: target.compare }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error ?? `The check failed (${res.status}).`);
        }
        if (!res.body) throw new Error("The server did not answer. Try again.");
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        let finished = false;
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf("\n")) >= 0) {
            const raw = buf.slice(0, nl);
            buf = buf.slice(nl + 1);
            if (!raw.trim() || mine !== seq.current) continue;
            const ev = JSON.parse(raw) as { stage: string; detail?: string; report?: ChangeReportData; error?: string };
            if (ev.stage === "error") throw new Error(ev.error);
            if (ev.stage === "done" && ev.report) {
              finished = true;
              setReport(ev.report);
              setStage(null);
            } else if (STAGES.some((s) => s.key === ev.stage)) {
              setStage({ key: ev.stage as StageKey, detail: ev.detail });
              if (ev.detail) setDetails((d) => ({ ...d, [ev.stage]: ev.detail }));
            }
          }
        }
        if (!finished) throw new Error("The server stopped before the check finished. Try again.");
      } catch (e) {
        if (mine === seq.current) {
          setError((e as Error).message);
          setStage(null);
        }
      }
    },
    [slug, onPr, onCompare],
  );

  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    if (initialCompare) run({ compare: initialCompare });
    else if (initialPr) run({ pr: initialPr });
  }, [initialPr, initialCompare, run]);

  const suggested = SUGGESTED[slug.toLowerCase()] ?? [];
  const documented = report?.findings.filter((f) => f.documented) ?? [];
  const quiet = report?.findings.filter((f) => !f.documented) ?? [];
  const high = documented.filter((f) => f.priority === "high").length;
  const activeIndex = stage ? STAGES.findIndex((s) => s.key === stage.key) : -1;

  return (
    <div className="report change">
      <header className="report-head">
        <h1>Before you merge</h1>
        <p>
          Paste a pull request or a comparison from <span className="mono">{slug}</span>. You&apos;ll see every line it removes or rewrites that history
          says was written on purpose, how strong that evidence is, and what to check. Clean-ups are where old bugs come back.
        </p>
      </header>

      <form
        className="change-form"
        onSubmit={(e) => {
          e.preventDefault();
          const t = parseTarget(input);
          if (t && "compare" in t && t.compare.includes(":")) setError("Comparisons between forks (owner:branch) aren't supported yet. Use two branches of this repository.");
          else if (t) run(t);
          else setError("Use a pull request number like 35, its GitHub link, or two branches like main...feature.");
        }}
      >
        <label htmlFor="pr-input" className="sr-only">
          Pull request or comparison
        </label>
        <input
          id="pr-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="#35, a pull request link, or main...feature"
          spellCheck={false}
          autoComplete="off"
        />
        <button type="submit" className="btn-amber" disabled={!input.trim() || !!stage}>
          Check
        </button>
      </form>

      {error && (
        <p className="report-error change-error" role="alert">
          {error}
        </p>
      )}

      {stage && (
        <ol className="stages compact change-stages" aria-live="polite">
          {STAGES.map((s, i) => {
            const state = i < activeIndex ? "done" : i === activeIndex ? "active" : "todo";
            return (
              <li key={s.key} className={`stage is-${state}`}>
                <span className="stage-dot" aria-hidden />
                <span className="stage-label">{s.label}</span>
                {details[s.key] && <span className="stage-value">{details[s.key]}</span>}
              </li>
            );
          })}
        </ol>
      )}

      {report && (
        <section className="change-result" aria-labelledby="change-result-h">
          <div className="change-summary">
            <h2 id="change-result-h">
              {documented.length === 0
                ? `No historical warning found in ${label(report)}`
                : `${label(report)} touches ${plural(documented.length, "place written on purpose", "places written on purpose")}${high ? `, ${high} high priority` : ""}`}
            </h2>
            <p>
              {documented.length === 0 && "That doesn't mean the change is safe: it means history gives no reason to stop. "}
              {coverageNotes(report).join(", ")}. Compared with <span className="mono">{report.base.slice(0, 7)}</span>, where the branch started.
            </p>
            {report.coverage?.historyLimited && (
              <p className="change-warn">This clone has shallow history, so older reasons may be missing.</p>
            )}
            <button
              type="button"
              className="btn-quiet sm"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(reportMarkdown(report));
                  onNotice("Copied as a pull request comment.");
                } catch {
                  onNotice("Copying was blocked by the browser.");
                }
              }}
            >
              Copy all as a PR comment
            </button>
          </div>

          {documented.length > 0 && (
            <ul className="findings">
              {documented.map((f) => (
                <Finding key={f.commit.sha} slug={slug} report={report} f={f} onNotice={onNotice} />
              ))}
            </ul>
          )}

          {quiet.length > 0 && (
            <details className="quiet">
              <summary>
                {plural(quiet.length, "lower-priority commit")}: lines this change touches were written without a linked issue or explanation
              </summary>
              <ul>
                {quiet.map((f) => (
                  <li key={f.commit.sha}>
                    <a href={f.commit.url} target="_blank" rel="noreferrer" className="mono">
                      {f.commit.sha.slice(0, 7)}
                    </a>{" "}
                    {f.commit.author}, {shortDate(f.commit.date)}: &ldquo;{f.commit.subject}&rdquo; ·{" "}
                    {f.locations.map((l) => `${l.file} ${lineRanges(l.lines)}`).join(", ")}
                  </li>
                ))}
              </ul>
            </details>
          )}

          <p className="report-foot">
            Priority and evidence come from fixed rules{report.policy ? ` (policy ${report.policy})` : ""}, not a model. A warning is advice to look
            again, not a prediction that something will break. <a href="/ai#rules">How the rules work</a>
          </p>
        </section>
      )}

      {!report && !stage && (
        <div className="change-pick">
          {suggested.length > 0 && (
            <section aria-labelledby="suggested-h">
              <h2 id="suggested-h">Good ones to try</h2>
              <ul className="pr-list">
                {suggested.map((s) => (
                  <li key={s.number}>
                    <button type="button" onClick={() => run({ pr: s.number })}>
                      <span className="mono">#{s.number}</span>
                      <span>{s.what}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="recent-h">
            <h2 id="recent-h">Recent pull requests</h2>
            {pulls === null ? (
              <p className="report-hint">Loading…</p>
            ) : pulls.length === 0 ? (
              <p className="report-hint">GitHub didn&apos;t list any. Paste a number or two branches above.</p>
            ) : (
              <ul className="pr-list">
                {pulls.map((p) => (
                  <li key={p.number}>
                    <button type="button" onClick={() => run({ pr: p.number })}>
                      <span className="mono">#{p.number}</span>
                      <span className="pr-title">{p.title}</span>
                      <span className={`pr-state is-${p.state}`}>{p.state}</span>
                      <span className="pr-meta">
                        {p.author} · {shortDate(p.updated)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
