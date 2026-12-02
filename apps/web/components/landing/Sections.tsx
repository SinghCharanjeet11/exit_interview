import Link from "next/link";
import CopyButton from "@/components/landing/CopyButton";
import { Mark } from "@/components/Mark";
import RichText from "@/components/RichText";
import change from "@/data/change-demo.json";
import { answerFor, demo, monthYear } from "@/lib/demo";

/* ---------------- before you merge ---------------- */

const ranges = (lines: number[]) => {
  const out: string[] = [];
  for (let i = 0; i < lines.length; ) {
    let j = i;
    while (j + 1 < lines.length && lines[j + 1] === lines[j]! + 1) j++;
    out.push(i === j ? `${lines[i]}` : `${lines[i]}–${lines[j]}`);
    i = j + 1;
  }
  return out.join(", ");
};

/** A real pull request, checked by the engine and recorded (data/change-demo.json). */
export function Guard() {
  const f = change.findings[0]!;
  const loc = f.locations[0]!;
  const issue = f.refs.find((r) => r.kind === "issue") ?? f.refs[0];
  return (
    <section id="guard" className="section" aria-labelledby="guard-h">
      <div className="split">
        <div className="split-copy">
          <h2 id="guard-h">That strange line was somebody&apos;s bug fix.</h2>
          <p className="lead">
            Clean-ups are where old bugs come back. Before a change lands, Exit Interview traces every line it removes or rewrites, and warns you about
            the ones history says were written on purpose, with the issue they settled.
          </p>
          <ul className="checks">
            <li>
              <b>In Kiro, as you save</b>
              <span>An agent hook checks your edit.</span>
            </li>
            <li>
              <b>On a pull request</b>
              <span>Paste the link, copy the warnings into the review.</span>
            </li>
            <li>
              <b>From any MCP client</b>
              <span>
                The <code>check_change</code> tool.
              </span>
            </li>
          </ul>
          <Link href={`/app?repo=${change.repo}&view=change&pr=${change.number}`} className="btn btn-ghost">
            Check {change.repo}#{change.number} yourself
          </Link>
        </div>
        <div className="guard-card" aria-label={`Warning for pull request ${change.number}`}>
          <div className="ui-head">
            <b>
              #{change.number} · {change.title}
            </b>
            <span>{change.checkedLines} removed lines traced</span>
          </div>
          <div className="guard-code" role="region" tabIndex={0} data-scroll-region aria-label={`${loc.file}, lines ${ranges(loc.lines)}, rewritten`}>
            <p className="guard-file">
              <code>{loc.file}</code>
              <span>rewritten</span>
            </p>
            {loc.text.map((t, i) => (
              <div key={i}>
                <em>{loc.lines[i]}</em>
                <i aria-hidden>−</i>
                {t.trim()}
              </div>
            ))}
          </div>
          <div className="guard-why">
            <p>
              <b>{f.commit.author}</b> wrote {loc.lines.length === 1 ? "this line" : "these lines"} in {monthYear(f.commit.date)} to settle{" "}
              {issue ? (
                <a href={issue.url} target="_blank" rel="noreferrer">
                  issue #{issue.number}
                </a>
              ) : (
                "an issue"
              )}
              {issue && "title" in issue && issue.title ? <>: &ldquo;{issue.title}&rdquo;.</> : "."}
            </p>
            <p className="guard-more">
              {change.findings.length > 1 ? `And ${change.findings.length - 1} more place in the same pull request. ` : ""}Quoted from the commit and
              the issue, linked to both.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- trust ---------------- */

export function Trust() {
  const a6 = answerFor(6)!;
  const kept = a6.answer.sentences.slice(0, 2);
  return (
    <section id="trust" className="section" aria-labelledby="trust-h">
      <div className="split">
        <div className="split-copy">
          <h2 id="trust-h">Other tools summarise history. Exit Interview cites it.</h2>
          <p className="lead">
            Before you see an answer, a verifier checks every sentence against the numbered evidence it was built from. Anything without a real
            source is removed, not softened.
          </p>
          <ul className="checks">
            <li>
              <b>No citation</b>
              <span>The sentence is removed.</span>
            </li>
            <li>
              <b>A source that was never read</b>
              <span>The citation is dropped.</span>
            </li>
            <li>
              <b>A misquote</b>
              <span>The sentence is removed.</span>
            </li>
            <li>
              <b>Nothing explains the line</b>
              <span>It says so, instead of guessing.</span>
            </li>
          </ul>
          <p className="fine">The rules are pinned down with property-based tests, so they hold for inputs nobody thought to write by hand.</p>
        </div>
        <div className="verifier" aria-label="Sentences checked by the verifier">
          <p className="verifier-head">
            Line 6 · <code>{demo.source[5]?.trim()}</code>
          </p>
          {kept.map((s, i) => (
            <div key={i} className="v-row is-kept">
              <span className="v-mark" aria-hidden>
                ✓
              </span>
              <p>
                <RichText text={s.text} />{" "}
                {s.cites.map((c) => (
                  <span key={c} className="cite">
                    {c}
                  </span>
                ))}
              </p>
            </div>
          ))}
          <div className="v-row is-cut">
            <span className="v-mark" aria-hidden>
              ×
            </span>
            <p>
              <s>The vary module was chosen because it was faster.</s>
              <span className="v-why">Removed: no source says this</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- knowledge at risk ---------------- */

export function Risk() {
  const files = demo.hauntedFiles.slice(0, 6);
  const left = demo.ghosts.filter((g) => g.departed).length;
  return (
    <section id="risk" className="section" aria-labelledby="risk-h">
      <div className="split is-flip">
        <div className="split-copy">
          <h2 id="risk-h">See which files only one person ever understood.</h2>
          <p className="lead">
            Before someone leaves, or long after they have. Exit Interview counts who wrote every line that is still in the code, and shows where the
            knowledge walked out of the door.
          </p>
          <p className="stat-line">
            In {demo.repo}, <b>{left}</b> of the {demo.ghosts.length} people who wrote the most code have left.
          </p>
          <Link href={`/app?repo=${demo.repo}&view=risk`} className="btn btn-ghost">
            See the full report
          </Link>
        </div>
        <div className="risk-card">
          <div className="ui-head">
            <b>Knowledge at risk · {demo.repo}</b>
            <span>written by people who left</span>
          </div>
          <ol>
            {files.map((f) => (
              <li key={f.file}>
                <code>{f.file}</code>
                <span className="meter" aria-hidden>
                  <span style={{ width: `${Math.round(f.departedShare * 100)}%` }} />
                </span>
                <span className="pct">{Math.round(f.departedShare * 100)}%</span>
                <span className={`who${f.busFactor === 1 ? " is-one" : ""}`}>{f.busFactor === 1 ? "1 person" : `${f.busFactor} people`}</span>
              </li>
            ))}
          </ol>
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

const KIRO_LINE = 30;
const KIRO_FROM = 24;

export function Kiro() {
  const a = answerFor(KIRO_LINE)!;
  const first = a.answer.sentences[0];
  return (
    <section id="kiro" className="section" aria-labelledby="kiro-h">
      <div className="split">
        <div className="split-copy">
          <h2 id="kiro-h">Ask without leaving the editor.</h2>
          <p className="lead">
            The MCP server gives Kiro four tools: <code>explain_line</code>, <code>trace_line</code>, <code>files_at_risk</code> and{" "}
            <code>list_contributors</code>. They work on the repository you already have open, private ones included.
          </p>
          <pre className="config">
            <code>{MCP}</code>
            <CopyButton text={MCP} />
          </pre>
        </div>
        <div className="window" aria-label={`Kiro asking Exit Interview about line ${KIRO_LINE}`}>
          <div className="window-bar">
            <i />
            <i />
            <i />
            <span>Kiro · {demo.file}</span>
          </div>
          <div className="window-body">
            <div className="window-code" role="region" tabIndex={0} data-scroll-region aria-label="lib/index.js in Kiro">
              {demo.source.slice(KIRO_FROM - 1, KIRO_FROM + 10).map((t, i) => (
                <div key={i} className={KIRO_FROM + i === KIRO_LINE ? "is-on" : undefined}>
                  <em>{KIRO_FROM + i}</em>
                  {t || " "}
                </div>
              ))}
            </div>
            <div className="window-chat">
              <p className="msg-me">Why can line {KIRO_LINE} take a regular expression?</p>
              <p className="msg-tool">explain_line · {a.evidence.length} sources read</p>
              <p className="msg-ans">
                {first ? <RichText text={first.text} /> : null}{" "}
                {first?.cites.map((c) => (
                  <span key={c} className="cite">
                    {c}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- what it is made of ---------------- */

const PARTS = [
  { icon: "git", title: "git history", text: "git log -L follows one line through every commit that touched it." },
  { icon: "filter", title: "Noise filter", text: "Skips commits that only reformatted, renamed or bumped a line, so the real author surfaces." },
  { icon: "github", title: "GitHub API", text: "Pull requests, review threads and the issues they close." },
  { icon: "model", title: "A language model", text: "Any OpenAI-compatible model, allowed to answer only from numbered evidence." },
  { icon: "verify", title: "Citation verifier", text: "Removes every sentence without a real source. Property-tested." },
  { icon: "mcp", title: "MCP server", text: "Four tools that bring all of it into Kiro." },
];

export function Parts() {
  return (
    <section id="parts" className="section" aria-labelledby="parts-h">
      <div className="section-head">
        <h2 id="parts-h">Six parts that were never meant to meet.</h2>
        <p className="lead">Built for the Kiroween 2026 Frankenstein category: separate technologies stitched into one tool.</p>
      </div>
      <ul className="parts">
        {PARTS.map((p) => (
          <li key={p.title}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="parts-icon" src={`/icons/${p.icon}.webp`} alt="" width={72} height={72} loading="lazy" decoding="async" />
            <div>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </div>
          </li>
        ))}
      </ul>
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
    q: "Who is Sam?",
    a: "A made-up new developer, animated with Google Flow for this page. Sam's code, commits and answers are real: they come from the public history of expressjs/cors.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="section" aria-labelledby="faq-h">
      <div className="faq">
        <div className="section-head">
          <h2 id="faq-h">Questions engineers ask first</h2>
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

/* ---------------- closing call ---------------- */

export function Cta() {
  return (
    <section className="cta" aria-labelledby="cta-h">
      <div className="cta-inner">
        <div>
          <h2 id="cta-h">Every team has a Sam. Give them the answers.</h2>
          <p className="lead">Open any public repository, click a line, and read why it exists, with a source for every sentence.</p>
        </div>
        <div className="cta-actions">
          <Link href="/app" className="btn btn-amber">
            Try it on a repository
          </Link>
          <a href="#kiro" className="btn btn-ghost">
            Use it in Kiro
          </a>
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
          <Link href="/" className="brand" aria-label="Exit Interview home">
            <Mark size={28} />
            <span>Exit Interview</span>
          </Link>
          <p>Know why every line of code exists. Every answer cites the commit, pull request or issue it came from.</p>
          <Link href="/app" className="btn btn-amber btn-sm">
            Open the app
          </Link>
        </div>
        <nav className="footer-col" aria-label="Product">
          <p>Product</p>
          <Link href="/#story">Sam&apos;s first week</Link>
          <Link href="/#try">Try it on a real file</Link>
          <Link href="/#risk">Knowledge at risk</Link>
          <Link href="/#kiro">Use it inside Kiro</Link>
          <Link href="/#faq">Questions</Link>
        </nav>
        <nav className="footer-col" aria-label="Project">
          <p>Project</p>
          <Link href="/#trust">How answers are checked</Link>
          <Link href="/#parts">What it is built from</Link>
          <a href="https://kiroween.devpost.com/" target="_blank" rel="noreferrer">
            Kiroween 2026
          </a>
          <Link href="/licenses">Licences and credits</Link>
          <Link href="/security">Report a vulnerability</Link>
        </nav>
        <nav className="footer-col" aria-label="Legal">
          <p>Legal</p>
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms of Service</Link>
          <Link href="/acceptable-use">Acceptable Use</Link>
          <Link href="/cookies">Cookies and Storage</Link>
          <Link href="/ai">AI Disclosure</Link>
          <Link href="/subprocessors">Service Providers</Link>
          <Link href="/accessibility">Accessibility</Link>
        </nav>
      </div>
      <div className="footer-base">
        <small>© {new Date().getFullYear()} Exit Interview</small>
      </div>
    </footer>
  );
}
