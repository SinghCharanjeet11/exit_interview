"use client";

import { memo, useEffect, useMemo, useRef } from "react";
import { tokenize } from "sugar-high";

const TYPES = ["identifier", "keyword", "string", "class", "property", "entity", "jsxliterals", "sign", "comment", "break", "space"] as const;
const COLOURED = /\.(m?[jt]sx?|cjs|json|jsonc)$/i;
const MAX_LINES = 4000;

type Tok = [number, string];

/** Split sugar-high's tokens into lines so each line can be its own button. */
function toLines(code: string): Tok[][] {
  const out: Tok[][] = [[]];
  for (const [t, v] of tokenize(code) as Tok[]) {
    const parts = v.split("\n");
    parts.forEach((p, i) => {
      if (i > 0) out.push([]);
      if (p) out[out.length - 1]!.push([t, p]);
    });
  }
  return out;
}

const Row = memo(function Row({
  n,
  text,
  toks,
  active,
  edge,
  onPick,
  setRef,
}: {
  n: number;
  text: string;
  toks: Tok[] | null;
  active: boolean;
  /** "top", "bottom", "both" or "" for a line inside a selected range. */
  edge: string;
  onPick: (n: number, extend?: boolean) => void;
  setRef: (n: number, el: HTMLButtonElement | null) => void;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={active}
      ref={(el) => setRef(n, el)}
      className={`ln${active ? " is-active" : ""}${active && edge !== "both" ? ` in-range${edge ? ` is-${edge}` : ""}` : ""}`}
      onClick={(e) => onPick(n, e.shiftKey)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.shiftKey) {
          e.preventDefault();
          onPick(n, true);
        }
      }}
      data-line={n}
    >
      <span className="ln-no">{n}</span>
      <code className="ln-code">
        {toks && toks.length ? toks.map(([t, v], i) => (
          <span key={i} className={`t-${TYPES[t] ?? "identifier"}`}>
            {v}
          </span>
        )) : text || " "}
      </code>
      {text.trim() && (
        <span className="ln-ask" aria-hidden>
          Why?
        </span>
      )}
    </button>
  );
});

interface Props {
  file: string;
  lines: string[];
  line: number | null;
  /** Last line of a selected range. */
  end?: number | null;
  onPick: (n: number, extend?: boolean) => void;
}

/**
 * The open file. Click a line, or move with ↑/↓ and press Enter, to ask why it exists.
 * Shift-click (or Shift+Enter) a second line to ask about the whole range.
 */
export default function CodeView({ file, lines, line, end, onPick }: Props) {
  const last = line && end && end > line ? end : line;
  const shown = lines.length > MAX_LINES ? lines.slice(0, MAX_LINES) : lines;
  const toks = useMemo(() => {
    if (!COLOURED.test(file)) return null;
    try {
      return toLines(shown.join("\n"));
    } catch {
      return null;
    }
  }, [file, shown]);

  const els = useRef(new Map<number, HTMLButtonElement>());
  const setRef = useRef((n: number, el: HTMLButtonElement | null) => {
    if (el) els.current.set(n, el);
    else els.current.delete(n);
  }).current;

  // Bring the selected line into view when a file opens at a line.
  useEffect(() => {
    if (line) els.current.get(line)?.scrollIntoView({ block: "center" });
  }, [file, lines]); // eslint-disable-line react-hooks/exhaustive-deps

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const cur = Number((document.activeElement as HTMLElement | null)?.dataset.line ?? line ?? 0);
    const next = Math.min(shown.length, Math.max(1, cur + (e.key === "ArrowDown" ? 1 : -1)));
    const el = els.current.get(next);
    if (el) {
      e.preventDefault();
      el.focus();
      el.scrollIntoView({ block: "nearest" });
    }
  };

  return (
    <div className="code" role="listbox" aria-multiselectable="true" aria-label={`Lines of ${file}`} onKeyDown={onKeyDown}>
      {shown.map((text, i) => {
        const n = i + 1;
        const active = !!line && !!last && n >= line && n <= last;
        const edge = !active ? "" : line === last ? "both" : n === line ? "top" : n === last ? "bottom" : "";
        return <Row key={i} n={n} text={text} toks={toks?.[i] ?? null} active={active} edge={edge} onPick={onPick} setRef={setRef} />;
      })}
      {lines.length > MAX_LINES && <p className="code-more">Showing the first {MAX_LINES.toLocaleString("en-GB")} of {lines.length.toLocaleString("en-GB")} lines.</p>}
    </div>
  );
}
