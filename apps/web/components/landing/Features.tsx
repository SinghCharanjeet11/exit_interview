import { demo, seanceFor, shortDate } from "@/lib/demo";

function Pct({ v }: { v: number }) {
  return <>{Math.round(v * 100)}%</>;
}

export default function Features() {
  const line6 = seanceFor(6)!;
  return (
    <section id="features" className="features section" aria-labelledby="features-h">
      <h2 id="features-h" className="h-section reveal">
        What the ghost knows
      </h2>
      <div className="cells">
        <article className="cell cell-text-top reveal">
          <div className="cell-text">
            <h3>Haunted files</h3>
            <p>Files ranked by how much was written by people who have left, with a bus factor for each. These are real numbers for {demo.repo}.</p>
          </div>
          <div className="cell-frag" data-ui>
            <table className="mini-table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Departed</th>
                  <th>Bus factor</th>
                </tr>
              </thead>
              <tbody>
                {demo.hauntedFiles.slice(0, 5).map((f) => (
                  <tr key={f.file}>
                    <td>
                      <code>{f.file}</code>
                    </td>
                    <td>
                      <span className="meter" style={{ ["--v" as string]: f.departedShare }} />
                      <Pct v={f.departedShare} />
                    </td>
                    <td>{f.busFactor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="cell cell-frag-top reveal">
          <div className="cell-frag" data-ui>
            <ul className="roster">
              {demo.ghosts.slice(0, 5).map((g) => (
                <li key={g.name}>
                  <span className="roster-name">{g.name}</span>
                  <span className="roster-era">
                    {new Date(g.firstCommit).getUTCFullYear()}–{new Date(g.lastCommit).getUTCFullYear()}
                  </span>
                  <span className={`chip ${g.departed ? "chip-gone" : "chip-here"}`}>{g.departed ? "Departed" : "Still here"}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="cell-text">
            <h3>A roll call of ghosts</h3>
            <p>Every contributor with their era and commit count. Anyone silent for six months counts as departed, and you can change that.</p>
          </div>
        </article>

        <article className="cell cell-text-top reveal">
          <div className="cell-text">
            <h3>Noise stays quiet</h3>
            <p>Formatting runs, lint fixes, renames, merges and dependency bumps are skipped, so the answer points at the change that carried intent.</p>
          </div>
          <div className="cell-frag" data-ui>
            <ol className="history">
              {line6.history.slice(0, 5).map((h) => (
                <li key={h.sha} className={h.noise ? "is-noise" : undefined}>
                  <code>{h.sha.slice(0, 7)}</code>
                  <span className="history-subject">{h.subject}</span>
                </li>
              ))}
            </ol>
          </div>
        </article>

        <article className="cell cell-frag-top reveal">
          <div className="cell-frag" data-ui>
            <div className="verify">
              <p className="ui-caption">Verifier · example</p>
              <p className="verify-kept">
                A reviewer asked “Why not use the `vary` module :)?” <span className="cite cite-static">E9</span>
              </p>
              <p className="verify-cut">
                Troy picked the module because it was faster.
                <span className="chip chip-gone">Removed: no source</span>
              </p>
            </div>
          </div>
          <div className="cell-text">
            <h3>The ghost cannot lie</h3>
            <p>A sentence without a real citation is removed before you see it. Quotes must appear word for word in the source they cite.</p>
          </div>
        </article>

        <article className="cell cell-text-top reveal">
          <div className="cell-text">
            <h3>Inside Kiro</h3>
            <p>The MCP server answers from the workspace you have open, so you can ask while you read the code.</p>
          </div>
          <div className="cell-frag" data-ui>
            <div className="chat">
              <p className="chat-me">Who wrote line 6 of lib/index.js, and why?</p>
              <p className="chat-tool">
                <code>ask_ghost</code> · {line6.evidence.length} sources
              </p>
              <p className="chat-ghost">
                The ghost of {line6.ghost?.name}, last seen {shortDate(line6.ghost!.lastSeen)}: a reviewer asked why the code did not use the vary module.
              </p>
            </div>
          </div>
        </article>

        <article className="cell cell-frag-top reveal">
          <div className="cell-frag" data-ui>
            <div className="file-editor">
              <p className="ui-caption">.exitinterview-ignore</p>
              <pre>
                <code>{`# People listed here are never quoted
# or used as a ghost. One per line.
mallory@example.com
octocat`}</code>
              </pre>
            </div>
          </div>
          <div className="cell-text">
            <h3>People can opt out</h3>
            <p>Add a name, email or GitHub login to one file and Exit Interview never quotes that person or speaks as them.</p>
          </div>
        </article>
      </div>
    </section>
  );
}
