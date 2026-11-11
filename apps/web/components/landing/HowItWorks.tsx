import { demo, KIND_LABEL, seanceFor, shortDate } from "@/lib/demo";
import CopyButton from "./CopyButton";

const MCP_CONFIG = `{
  "mcpServers": {
    "exit-interview": {
      "command": "npx",
      "args": ["tsx", "packages/mcp/src/server.ts"],
      "env": { "SEANCE_CACHE_DIR": ".seance-cache" }
    }
  }
}`;

const QUESTION = "Why does cors answer preflight requests with 204 by default? Ask the ghost about lib/index.js line 12.";

const TOOLS = [
  { name: "ask_ghost", text: "Why a line is written the way it is, with every sentence cited." },
  { name: "trace_line", text: "Every commit that changed a line, with noise marked." },
  { name: "haunted_files", text: "Files written mostly by people who have left." },
  { name: "list_ghosts", text: "Contributors, their era and whether they are still around." },
];

const NOISE_LABEL: Record<string, string> = {
  formatting: "skipped: formatting",
  "whitespace-only": "skipped: whitespace",
  merge: "skipped: merge",
  "rename-or-move": "skipped: rename",
  "dependency-bump": "skipped: dependency bump",
  typo: "skipped: typo",
};

export default function HowItWorks() {
  const seance = seanceFor(12)!;
  const cited = new Set(seance.answer.sentences.flatMap((s) => s.cites));
  return (
    <section id="how" className="how section" aria-labelledby="how-h">
      <h2 id="how-h" className="h-section" data-split>
        How a séance runs
      </h2>

      <div className="exchange reveal">
        <p className="ex-say">First, give Kiro the ghost.</p>
        <div className="ex-call">
          <pre>
            <code>{MCP_CONFIG}</code>
          </pre>
          <CopyButton text={MCP_CONFIG} />
        </div>
        <div className="ex-response" data-ui>
          <p className="ui-caption">exit-interview · 4 tools</p>
          <ul className="tool-list">
            {TOOLS.map((t, i) => (
              <li key={t.name} className={i === 0 ? "is-hover" : undefined}>
                <code>{t.name}</code>
                <span>{t.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="exchange reveal">
        <p className="ex-say">Then ask about a line.</p>
        <div className="ex-call ex-call-prompt">
          <p>{QUESTION}</p>
          <CopyButton text={QUESTION} />
        </div>
        <div className="ex-response" data-ui>
          <p className="ui-caption">trace_line · {demo.file}:12 · {seance.history.length} commits</p>
          <ol className="history">
            {seance.history.slice(0, 6).map((h) => (
              <li key={h.sha} className={h.noise ? "is-noise" : undefined}>
                <code>{h.sha.slice(0, 7)}</code>
                <span className="history-subject">{h.subject}</span>
                <span className="history-meta">{h.noise ? NOISE_LABEL[h.noiseReason ?? ""] ?? "skipped" : `${h.author}, ${shortDate(h.date)}`}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="exchange reveal">
        <p className="ex-say">Last, check every source.</p>
        <div className="ex-response ex-wide" data-ui>
          <p className="ui-caption">ask_ghost · {seance.evidence.length} pieces of evidence · {seance.answer.sentences.length} sentences kept</p>
          <ol className="answer-lines">
            {seance.answer.sentences.map((s, i) => (
              <li key={i}>
                {s.text}{" "}
                {s.cites.map((c) => (
                  <span key={c} className="cite cite-static">
                    {c}
                  </span>
                ))}
              </li>
            ))}
          </ol>
          <table className="evidence-table">
            <thead>
              <tr>
                <th>Id</th>
                <th>Kind</th>
                <th>Author</th>
                <th>Date</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {seance.evidence
                .filter((e) => cited.has(e.id))
                .map((e) => (
                  <tr key={e.id}>
                    <td>
                      <span className="cite cite-static">{e.id}</span>
                    </td>
                    <td>{KIND_LABEL[e.kind]}</td>
                    <td>{e.author}</td>
                    <td>{shortDate(e.date)}</td>
                    <td>
                      <a href={e.url} target="_blank" rel="noreferrer">
                        {e.title ?? e.url.replace("https://github.com/", "")}
                      </a>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
