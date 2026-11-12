import { KIND_LABEL, monthYear, shortDate, type DemoAnswer } from "@/lib/demo";
import RichText from "@/components/RichText";

export const SILENT = "No commit, review or issue explains this line yet.";

/** A verified answer: every sentence links to the evidence it came from. */
export default function AnswerCard({ result, compact = false }: { result: DemoAnswer; compact?: boolean }) {
  const cited = new Set(result.answer.sentences.flatMap((s) => s.cites));
  const sources = result.evidence.filter((e) => cited.has(e.id));
  return (
    <div className="answer" role="region" aria-label={`Why line ${result.line} exists`}>
      <p className="answer-who">
        Line {result.line}
        {result.ghost && (
          <>
            {" "}
            · last changed with intent by <strong>{result.ghost.name}</strong>, {monthYear(result.ghost.lastSeen)}
          </>
        )}
      </p>
      {result.answer.silent ? (
        <p className="answer-silent">{SILENT}</p>
      ) : (
        <ol className="answer-lines">
          {result.answer.sentences.map((s, i) => (
            <li key={i}>
              <RichText text={s.text} />{" "}
              {s.cites.map((c) => {
                const e = result.evidence.find((x) => x.id === c);
                return (
                  <a key={c} className="cite" href={e?.url} target="_blank" rel="noreferrer" title={e?.title ?? e?.url}>
                    {c}
                  </a>
                );
              })}
            </li>
          ))}
        </ol>
      )}
      {!compact && sources.length > 0 && (
        <ul className="answer-sources">
          {sources.map((e) => (
            <li key={e.id}>
              <span className="cite cite-static">{e.id}</span>
              <a href={e.url} target="_blank" rel="noreferrer">
                {KIND_LABEL[e.kind]} by {e.author}
              </a>
              <span className="answer-date">{shortDate(e.date)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="answer-note">
        {result.mode === "model"
          ? "AI summary of public history. Every sentence is checked against its source."
          : "Written from public history without a model. Quotes are verbatim and every sentence links to its source."}
      </p>
    </div>
  );
}
