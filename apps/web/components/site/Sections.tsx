import Image from "next/image";
import { answerFor, demo, KIND_LABEL, monthYear, shortDate } from "@/lib/demo";
import CopyButton from "@/components/site/CopyButton";
import { Mark } from "@/components/site/Hero";

const NOISE: Record<string, string> = {
  formatting: "skipped: formatting",
  "whitespace-only": "skipped: whitespace",
  merge: "skipped: merge",
  "rename-or-move": "skipped: rename",
  "dependency-bump": "skipped: dependency bump",
  typo: "skipped: typo",
};

/* ---------------- marquee bands ---------------- */

export function Bands() {
  const lib = demo.hauntedFiles.find((f) => f.file === demo.file);
  const a = [
    `${demo.repo}`,
    `${demo.versions.length} versions of ${demo.file}`,
    "every sentence cited",
    "noise commits skipped",
    "works inside Kiro",
    `bus factor ${lib?.busFactor ?? 1} on ${demo.file}`,
  ];
  const b = ["commit", "pull request", "review", "issue", "answer", "source", "commit", "pull request", "review", "issue"];
  const row = (items: string[]) => [...items, ...items].map((t, i) => <span key={i}>{t}</span>);
  return (
    <div className="bands" aria-hidden>
      <div className="band band-a">
        <div className="band-track">{row(a)}</div>
      </div>
      <div className="band band-b">
        <div className="band-track">{row(b)}</div>
      </div>
    </div>
  );
}

/* ---------------- problem ---------------- */

export function Problem() {
  const risky = demo.hauntedFiles.filter((f) => f.departedShare >= 0.5).length;
  const lib = demo.hauntedFiles.find((f) => f.file === demo.file);
  const top = lib?.authors[0];
  return (
    <section className="section" aria-labelledby="problem-h">
      <div className="section-head">
        <h2 id="problem-h" className="d2 split">
          When an engineer leaves, <span className="hl hl-lilac">the reasons</span> leave too.
        </h2>
        <p className="lead">
          The answer to “why is this here?” usually exists. It is buried in a commit message, a review thread or the issue that started it, written by someone
          who has moved on.
        </p>
      </div>
      <div className="problem-grid">
        <figure className="film tilt-in" style={{ margin: 0 }}>
          <video src="/media/empty-desk.mp4" autoPlay muted loop playsInline preload="metadata" aria-label="An empty desk at dusk, code still on the monitor" />
          <div className="stat stat-a">
            <b>
              {risky} of {demo.hauntedFiles.length}
            </b>
            files in {demo.repo} were mostly written by people who no longer commit.
          </div>
        </figure>
        <figure className="film tilt-in" style={{ margin: 0 }}>
          <video src="/media/handover.mp4" autoPlay muted loop playsInline preload="metadata" aria-label="One engineer handing a laptop to another" />
          {top && (
            <div className="stat stat-b">
              <b>{Math.round(top.share * 100)}%</b>
              of {demo.file} was written by {top.name.split(" ")[0]}, last seen {monthYear(demo.ghosts.find((g) => g.name === top.name)?.lastCommit ?? demo.recordedAt)}.
            </div>
          )}
        </figure>
      </div>
    </section>
  );
}

/* ---------------- step cards (rendered inside the pinned Steps section) ---------------- */

export function StepCards() {
  const a = answerFor(12)!;
  const cited = new Set(a.answer.sentences.flatMap((s) => s.cites));
  const ev = a.evidence.filter((e) => cited.has(e.id)).sort((x, y) => x.date.localeCompare(y.date));
  return (
    <>
      <article className="card card-cobalt" data-card="0">
        <span className="card-step">Step 1 · Trace</span>
        <h3 className="d3">Follow line 12 through every commit, and skip the noise.</h3>
        <div className="panel-ui">
          <ol className="history">
            {a.history.slice(0, 7).map((h) => (
              <li key={h.sha} className={h.noise ? "is-noise" : undefined}>
                <code>{h.sha.slice(0, 7)}</code>
                <span className="history-subject">{h.subject}</span>
                <span className="history-meta">{h.noise ? NOISE[h.noiseReason ?? ""] ?? "skipped" : `${h.author.split(" ")[0]}, ${monthYear(h.date)}`}</span>
              </li>
            ))}
          </ol>
        </div>
      </article>
      <article className="card card-orange" data-card="1">
        <span className="card-step">Step 2 · Gather</span>
        <h3 className="d3">Pull in the pull request, the review and the issue behind it.</h3>
        <div className="panel-ui">
          <ul className="ev">
            {ev.map((e) => (
              <li key={e.id}>
                <span className="cite">{e.id}</span>
                <span>
                  <b>{e.title ?? KIND_LABEL[e.kind]}</b>
                  <small>
                    {KIND_LABEL[e.kind]} · {e.author} · {shortDate(e.date)}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </article>
      <article className="card card-mint" data-card="2">
        <span className="card-step">Step 3 · Answer</span>
        <h3 className="d3">Explain it in plain words, with a source on every sentence.</h3>
        <div className="panel-ui">
          <ol className="answer-lines">
            {a.answer.sentences.map((s, i) => (
              <li key={i}>
                {s.text}{" "}
                {s.cites.map((c) => (
                  <span key={c} className="cite">
                    {c}
                  </span>
                ))}
              </li>
            ))}
          </ol>
        </div>
      </article>
    </>
  );
}

/* ---------------- trust ---------------- */

export function Trust() {
  const a6 = answerFor(6)!;
  const kept = a6.answer.sentences.filter((s) => /dougwilson|soarez/.test(s.text)).slice(0, 2);
  return (
    <section className="section" aria-labelledby="trust-h">
      <div className="trust">
        <div className="trust-art pop-in">
          <Image src="/media/glass-shield.jpg" alt="" width={1024} height={1024} sizes="(max-width: 1000px) 90vw, 40vw" />
        </div>
        <div>
          <h2 id="trust-h" className="d2 split">
            Every sentence has a source, <span className="hl hl-mint">or it isn&apos;t said.</span>
          </h2>
          <div className="sentences">
            {kept.map((s, i) => (
              <div key={i} className="sentence slide-in">
                <span className="text">{s.text}</span>
                {s.cites.map((c) => (
                  <span key={c} className="cite">
                    {c}
                  </span>
                ))}
              </div>
            ))}
            <div className="sentence cut slide-in">
              <span className="text">Example: “Troy picked the vary module because it was faster.”</span>
              <span className="stamp">REMOVED · NO SOURCE</span>
            </div>
          </div>
          <p className="lead" style={{ marginTop: 24 }}>
            A verifier checks every sentence before you see it. No citation, a citation to evidence that was never sent, or a misquote: the sentence is
            removed. Property-based tests hold it to that.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ---------------- kiro ---------------- */

const MCP = `{
  "mcpServers": {
    "exit-interview": {
      "command": "npx",
      "args": ["tsx", "packages/mcp/src/server.ts"]
    }
  }
}`;

export function Kiro() {
  const a = answerFor(12)!;
  const first = a.answer.sentences[0];
  return (
    <section id="kiro" className="section" aria-labelledby="kiro-h">
      <div className="kiro">
        <div className="window swing-in" aria-label="Kiro asking Exit Interview about line 12">
          <div className="window-bar">
            <i />
            <i />
            <i />
            <span>Kiro · {demo.file}</span>
          </div>
          <div className="window-body">
            <div className="window-code">
              {demo.source.slice(0, 15).map((t, i) => (
                <div key={i} className={i === 11 ? "is-sel" : undefined}>
                  <em>{i + 1}</em>
                  {t || " "}
                </div>
              ))}
            </div>
            <div className="window-chat">
              <p className="msg-me">Why does line 12 default to 204?</p>
              <p className="msg-tool">explain_line · {a.evidence.length} sources</p>
              <p className="msg-ans">
                {first?.text}{" "}
                {first?.cites.map((c) => (
                  <span key={c} className="cite">
                    {c}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>
        <div className="kiro-copy">
          <h2 id="kiro-h" className="d2 split">
            Ask without <span className="hl hl-lilac">leaving</span> the editor.
          </h2>
          <p className="lead">
            The MCP server gives Kiro four tools: <code>explain_line</code>, <code>trace_line</code>, <code>files_at_risk</code> and{" "}
            <code>list_contributors</code>. They work on the repository you already have open.
          </p>
          <pre className="config">
            <code>{MCP}</code>
            <CopyButton text={MCP} />
          </pre>
        </div>
      </div>
    </section>
  );
}

/* ---------------- the stitched stack ---------------- */

const PARTS = [
  { img: "icon-branch", title: "git history", text: "git log -L follows one line through every commit that touched it.", bg: "var(--cobalt)" },
  { img: "icon-magnifier", title: "GitHub API", text: "Pull requests, review threads and the issues they close.", bg: "var(--orange)" },
  { img: "icon-citation", title: "A language model", text: "Any OpenAI-compatible model, allowed to answer only from numbered evidence.", bg: "var(--ink)" },
  { img: "icon-shield", title: "Citation verifier", text: "Removes every sentence without a real source. Property-tested.", bg: "var(--mint)" },
  { img: "icon-plug", title: "MCP server", text: "Four tools that bring all of it into Kiro.", bg: "var(--lilac)" },
  { img: "icon-stack", title: "Noise filter", text: "Skips commits that only reformatted, renamed or bumped a line, so the real author surfaces.", bg: "var(--butter)" },
];

export function Parts() {
  return (
    <section id="parts" className="section" aria-labelledby="parts-h">
      <div className="section-head">
        <h2 id="parts-h" className="d2 split">
          Six parts that were <span className="hl hl-butter">never meant</span> to meet.
        </h2>
        <p className="lead">Built for the Kiroween 2026 Frankenstein category: separate technologies stitched into one tool.</p>
      </div>
      <div className="parts">
        {PARTS.map((p) => (
          <article key={p.title} className="part" style={{ background: p.bg }}>
            <Image src={`/media/glass-${p.img.replace("icon-", "")}.jpg`} alt="" width={1024} height={1024} sizes="(max-width: 640px) 90vw, (max-width: 1000px) 45vw, 30vw" />
            <div className="part-body" style={{ background: "var(--white)" }}>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ---------------- questions ---------------- */

const QA = [
  {
    q: "How do I know the answer is right?",
    a: "Every sentence links to the commit, pull request, review or issue it came from, and a verifier removes anything without a real source. When the history does not explain a line, Exit Interview says so instead of guessing.",
  },
  {
    q: "Does my code leave my machine?",
    a: "Repositories are cloned into a local cache. Only the evidence for one question is sent to the model you configure. With no model configured, answers quote the history directly.",
  },
  {
    q: "Which model does it use?",
    a: "Any endpoint that speaks the OpenAI-compatible chat API, set with three environment variables. The model only sees the numbered evidence.",
  },
  {
    q: "Does it work on private repositories?",
    a: "Inside Kiro, yes: the MCP server reads the repository you have open. The hosted app is for public GitHub repositories.",
  },
  {
    q: "How does it decide someone has left?",
    a: "A contributor counts as having left when their last commit is more than 180 days older than the repository's newest commit. The threshold is configurable.",
  },
  {
    q: "What is the bus factor?",
    a: "The fewest people who together wrote more than half of a file. A bus factor of one means a single person holds most of that file's history.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="section" aria-labelledby="faq-h">
      <div className="faq">
        <div className="section-head" style={{ marginBottom: 0 }}>
          <h2 id="faq-h" className="d2 split">
            Good <span className="hl hl-orange">questions</span>
          </h2>
          <p className="lead">The ones engineers ask first.</p>
        </div>
        <div className="faq-list">
          {QA.map((x, i) => (
            <details key={x.q} className="qa" name="faq" open={i === 0}>
              <summary>{x.q}</summary>
              <p>{x.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- footer ---------------- */

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <a href="#" className="footer-mark" aria-label="Exit Interview, back to top">
            <Mark size={34} />
            Exit Interview
          </a>
          <p>Know why every line of code exists. Every answer cites the commit, pull request or issue it came from.</p>
          <a href="/app" className="nav-cta footer-cta">
            Open the app
          </a>
        </div>
        <nav className="footer-col" aria-label="Product">
          <p>Product</p>
          <a href="#demo">Try the demo</a>
          <a href="#how">How it works</a>
          <a href="#risk">Knowledge at risk</a>
          <a href="/app">The app</a>
        </nav>
        <nav className="footer-col" aria-label="Developers">
          <p>Developers</p>
          <a href="#kiro">Use it inside Kiro</a>
          <a href="#faq">Questions</a>
        </nav>
        <div className="footer-col">
          <p>Project</p>
          <span>Kiroween 2026</span>
          <span>Frankenstein category</span>
          <span>MIT licensed</span>
        </div>
      </div>
      <div className="footer-base">
        <small>
          Demo data recorded from {demo.repo} (MIT) on {shortDate(demo.recordedAt)}. Films and renders made with Google Flow.
        </small>
        <small>© 2026 Exit Interview</small>
      </div>
    </footer>
  );
}
