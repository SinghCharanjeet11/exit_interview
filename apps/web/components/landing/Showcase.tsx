"use client";

import { useState } from "react";
import { demo, seanceFor, shortDate } from "@/lib/demo";
import { AnswerCard } from "./SeanceFragment";

const LINE = 12;

function Row({ state, onAsk }: { state: "found" | "asked" | "answered"; onAsk?: () => void }) {
  const seance = seanceFor(LINE)!;
  const latest = seance.history.find((h) => !h.noise)!;
  return (
    <div className={`row row-${state}`} data-ui>
      <div className="row-line">
        <span className="ln-no">{LINE}</span>
        <code className="ln-code">{demo.source[LINE - 1]}</code>
      </div>
      <div className="row-blame">
        <span>{latest.author}</span>
        <span>{shortDate(latest.date)}</span>
        <span className="row-subject">{latest.subject}</span>
        <code className="row-sha">{latest.sha.slice(0, 7)}</code>
      </div>
      {state !== "found" && state !== "answered" && (
        <div className="row-actions">
          <button type="button" className="ui-btn ui-btn-primary" onClick={onAsk}>
            Ask why
          </button>
          <a className="ui-btn" href={`https://github.com/${demo.repo}/commit/${latest.sha}`} target="_blank" rel="noreferrer">
            Open commit
          </a>
          <a className="ui-btn" href="#how">
            Trace history
          </a>
        </div>
      )}
      {state === "answered" && (
        <div className="row-answer">
          <AnswerCard seance={seance} compact />
        </div>
      )}
    </div>
  );
}

export default function Showcase() {
  const [asked, setAsked] = useState(false);
  return (
    <section className="showcase section" aria-labelledby="showcase-h">
      <h2 id="showcase-h" className="h-section reveal">
        Every line has a reason
      </h2>
      <div className="states">
        <div className="state reveal">
          <p className="state-word">Found</p>
          <Row state="found" />
        </div>
        <div className="state reveal">
          <p className="state-word">Asked</p>
          {asked ? <Row state="answered" /> : <Row state="asked" onAsk={() => setAsked(true)} />}
        </div>
        <div className="state reveal">
          <p className="state-word">Answered</p>
          <Row state="answered" />
        </div>
      </div>
    </section>
  );
}
