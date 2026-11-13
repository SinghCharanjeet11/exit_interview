"use client";

import { useState } from "react";

type State = "idle" | "copied" | "failed";

/** Copies text, and says so either way: "Copied", or how to copy by hand when the clipboard is blocked. */
export default function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [state, setState] = useState<State>("idle");
  const settle = (s: State) => {
    setState(s);
    setTimeout(() => setState("idle"), s === "failed" ? 4000 : 1800);
  };
  return (
    <>
      <button
        type="button"
        className={`copy-btn${state === "failed" ? " is-failed" : ""}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            settle("copied");
          } catch {
            settle("failed");
          }
        }}
      >
        {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {state === "copied" ? "Copied to the clipboard." : state === "failed" ? "Copy failed. Select the text and copy it by hand." : ""}
      </span>
    </>
  );
}
