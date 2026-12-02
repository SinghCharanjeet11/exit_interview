"use client";

import type { Speech } from "@/lib/use-speech";

/** Listen / Stop for a block of sentences. Renders nothing where the browser can't speak. */
export default function ListenButton({ speech, sentences, className = "btn-quiet sm", label = "Listen" }: { speech: Speech; sentences: string[]; className?: string; label?: string }) {
  if (!speech.supported || sentences.length === 0) return null;
  return (
    <button
      type="button"
      className={`${className} listen${speech.speaking ? " is-speaking" : ""}`}
      aria-pressed={speech.speaking}
      onClick={() => (speech.speaking ? speech.stop() : speech.play(sentences))}
    >
      {speech.speaking ? (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
          <rect x="4" y="4" width="8" height="8" rx="1.5" fill="currentColor" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
          <path d="M3 6h2.5L9 3v10L5.5 10H3z" fill="currentColor" />
          <path d="M11.2 5.6a3.4 3.4 0 010 4.8M12.9 3.9a5.8 5.8 0 010 8.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )}
      {speech.speaking ? "Stop" : label}
      {speech.speaking && (
        <span className="listen-bars" aria-hidden>
          <i />
          <i />
          <i />
        </span>
      )}
    </button>
  );
}
