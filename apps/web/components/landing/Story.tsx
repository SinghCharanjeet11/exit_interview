"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import RichText from "@/components/RichText";
import LoopVideo from "@/components/landing/LoopVideo";
import { answerFor, demo, monthYear } from "@/lib/demo";

const NOISE: Record<string, string> = {
  formatting: "only reformatted it",
  "whitespace-only": "only changed whitespace",
  merge: "merge commit",
  "rename-or-move": "only moved the file",
  "dependency-bump": "dependency bump",
  typo: "typo fix",
};

const SCENES = [
  { n: 1, title: "Day one", alt: "Sam at a desk in a dim office at dusk, looking up at a tangled knot of grey cables" },
  { n: 2, title: "Line 12", alt: "Sam squinting at a strip of blue light that loops back into a dead end" },
  { n: 3, title: "Nobody knows", alt: "Sam resting their chin on one hand late at night, a faded figure walking away in a speech bubble" },
  { n: 4, title: "Ask the history", alt: "Amber threads running from Sam's laptop into the knot, one point of it glowing" },
  { n: 5, title: "The pieces fit", alt: "The knot turned into a neat amber constellation while Sam smiles at dawn" },
  { n: 6, title: "Friday", alt: "Sam stretching with a big smile in golden morning light, a ticked sticky note on the laptop" },
];

function Blame() {
  const a = answerFor(12)!;
  const noise = a.history.find((h) => h.noise);
  return (
    <div className="ui">
      <div className="ui-head">
        <b>{demo.file}</b>
        <span>git blame</span>
      </div>
      <div className="ui-code">
        {[11, 12, 13].map((n) => (
          <div key={n} className={n === 12 ? "is-on" : undefined}>
            <em>{n}</em>
            {demo.source[n - 1]}
          </div>
        ))}
      </div>
      {noise && (
        <div className="ui-row is-skip">
          <code>{noise.sha.slice(0, 7)}</code>
          <span>{noise.subject}</span>
          <small>{NOISE[noise.noiseReason ?? ""] ?? "noise"}</small>
        </div>
      )}
    </div>
  );
}

function Chat() {
  return (
    <div className="ui" aria-label="An example team chat">
      <div className="ui-head">
        <b>#backend</b>
        <span>11:42 PM</span>
      </div>
      <div className="ui-chat">
        <p>
          <i className="av">S</i>
          <span>
            <b>Sam</b> Does anyone know why the preflight reply is 204?
          </span>
        </p>
        <p>
          <i className="av">P</i>
          <span>
            <b>Priya</b> No idea, that&apos;s from before my time.
          </span>
        </p>
        <p>
          <i className="av">D</i>
          <span>
            <b>Dev</b> The person who wrote it left years ago.
          </span>
        </p>
      </div>
    </div>
  );
}

function Rewind() {
  const a = answerFor(12)!;
  const writerAt = a.history.findIndex((h) => !h.noise);
  const rows = a.history.slice(0, Math.max(4, writerAt + 2));
  return (
    <div className="ui">
      <div className="ui-head">
        <b>Every commit that changed line 12</b>
        <span>newest first</span>
      </div>
      {rows.map((h, i) => (
        <div key={h.sha} className={`ui-row${h.noise ? " is-skip" : ""}${i === writerAt ? " is-hit" : ""}`}>
          <code>{h.sha.slice(0, 7)}</code>
          <span>{h.subject}</span>
          <small>{h.noise ? "skipped" : i === writerAt ? "wrote this line" : monthYear(h.date)}</small>
        </div>
      ))}
    </div>
  );
}

function Answer() {
  const a = answerFor(12)!;
  const writer = a.history.find((h) => !h.noise);
  const cited = new Set(a.answer.sentences.flatMap((s) => s.cites));
  return (
    <div className="ui">
      <div className="ui-answer">
        <p className="ui-who">
          Written by <b>{writer?.author}</b>, {writer ? monthYear(writer.date) : ""} · {cited.size} sources
        </p>
        {a.answer.sentences.slice(0, 2).map((s, i) => (
          <p key={i}>
            <RichText text={s.text} />{" "}
            {s.cites.map((c) => (
              <span key={c} className="cite">
                {c}
              </span>
            ))}
          </p>
        ))}
      </div>
    </div>
  );
}

function PullRequest() {
  const a = answerFor(12)!;
  const s = a.answer.sentences[0];
  return (
    <div className="ui" aria-label="The answer pasted into a pull request">
      <div className="ui-head">
        <b>Fix CORS preflight for Safari</b>
        <span>pull request</span>
      </div>
      <div className="ui-pr">
        <p className="ui-pr-who">
          <i className="av">S</i> <b>Sam</b> commented
        </p>
        <p className="ui-pr-h">
          Why <code>lib/index.js:12</code> exists
        </p>
        {s && (
          <p>
            <RichText text={s.text} />{" "}
            {s.cites.map((c) => (
              <span key={c} className="cite">
                {c}
              </span>
            ))}
          </p>
        )}
        <p className="ui-pr-foot">Copied from Exit Interview with one click</p>
      </div>
    </div>
  );
}

const COPY: { h: string; p: React.ReactNode; ui?: React.ReactNode }[] = [
  {
    h: "Sam's first ticket: fix the CORS bug before Friday.",
    p: (
      <>
        The code is thirteen years old. The person who wrote this part <b>left long ago</b>, and nobody on the team has touched the file since.
      </>
    ),
  },
  {
    h: "Everything leads to one line.",
    p: (
      <>
        Why does <code>optionsSuccessStatus</code> default to 204? <b>git blame</b> points at a commit that only reformatted the file. A dead end.
      </>
    ),
    ui: <Blame />,
  },
  {
    h: "Sam asks the team. Nobody remembers.",
    p: <>Three coffees later, the only person who knew the answer is a greyed-out name in the commit log.</>,
    ui: <Chat />,
  },
  {
    h: "So Sam asks the history instead.",
    p: (
      <>
        Paste the repository, click line 12. Exit Interview walks back through <b>every commit</b> that touched it, skips the reformat, and stops at
        the one that actually wrote the line.
      </>
    ),
    ui: <Rewind />,
  },
  {
    h: "The tangle turns into a story.",
    p: (
      <>
        A plain answer, built from the pull request, the review thread and the issue. <b>Every sentence links to its source</b>, so Sam can check
        it.
      </>
    ),
    ui: <Answer />,
  },
  {
    h: "Sam ships the fix, and leaves the answer for the next person.",
    p: <>One click copies the answer into the pull request. The next new hire starts from the answer, not from zero.</>,
    ui: (
      <>
        <PullRequest />
        <div className="story-cta">
          <Link href="/app" className="btn btn-amber">
            Try it on a repository
          </Link>
          <Link href="/app?repo=expressjs/cors&file=lib/index.js&line=12" className="btn btn-ghost">
            Open Sam&apos;s line 12
          </Link>
        </div>
      </>
    ),
  },
];

/**
 * Sam's first week. The stage stays put while the copy scrolls; the scroll position only
 * picks which scene's loop is showing (no scrubbing), so normal video files work everywhere.
 * The room goes from cold blue-grey to amber as Sam understands.
 */
export default function Story() {
  const [current, setCurrent] = useState(1);
  const steps = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(Number((e.target as HTMLElement).dataset.scene));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    steps.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const scene = SCENES[current - 1]!;

  return (
    <section id="story" className="story" aria-labelledby="story-h" data-scene={current}>
      <div className="story-intro">
        <h2 id="story-h">Sam&apos;s first week</h2>
        <p>Six scenes, one line of real code. Everything Sam sees on screen is what Exit Interview actually returned for expressjs/cors.</p>
      </div>

      <div className="story-grid">
        <div className="story-stage" aria-hidden>
          <div className="story-frame">
            {SCENES.map((s) => (
              <div key={s.n} className={`story-layer${s.n === current ? " is-on" : ""}`}>
                <LoopVideo src={`/story/scene-${s.n}.mp4`} poster={`/story/scene-${s.n}.webp`} label={s.alt} active={s.n === current} />
              </div>
            ))}
          </div>
          <div className="story-meta">
            <span>
              Scene <b>{current}</b> of 6 · {scene.title}
            </span>
            <span className="pips">
              {SCENES.map((s) => (
                <i key={s.n} className={s.n <= current ? "on" : undefined} />
              ))}
            </span>
          </div>
        </div>

        <ol className="story-steps">
          {COPY.map((c, i) => (
            <li
              key={i}
              ref={(el) => {
                steps.current[i] = el;
              }}
              data-scene={i + 1}
              className={`story-step${current === i + 1 ? " is-active" : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="story-still" src={`/story/scene-${i + 1}-sm.webp`} alt={SCENES[i]!.alt} loading="lazy" decoding="async" width={800} height={447} />
              <p className="story-label">
                Scene {i + 1} · {SCENES[i]!.title}
              </p>
              <h3>{c.h}</h3>
              <p className="story-text">{c.p}</p>
              {c.ui}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
