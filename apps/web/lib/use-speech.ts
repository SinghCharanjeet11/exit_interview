"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Read a list of sentences aloud with the browser's own speech engine (Web Speech API), one
 * utterance per sentence so the page can highlight the sentence being spoken.
 *
 * - No network, no library, no account: `speechSynthesis` ships with the browser.
 * - Generic system voices only. Nobody's real voice is imitated (see the AI disclosure).
 * - Speaking stops when the component unmounts or `key` changes, so an old answer never keeps
 *   talking over a new one.
 */
export interface Speech {
  supported: boolean;
  speaking: boolean;
  /** Index of the sentence being spoken, or -1. */
  current: number;
  play: (sentences: string[]) => void;
  stop: () => void;
}

/** Turn answer text into something that sounds right: no citation ids, no backticks, spelled-out symbols. */
export function speakable(text: string): string {
  return text
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[(E\d+)\]/g, "")
    .replace(/#(\d+)/g, "number $1")
    .replace(/\s+/g, " ")
    .trim();
}

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  const natural = voices.find((v) => /natural|neural|online/i.test(v.name));
  return natural ?? voices.find((v) => /^en-(GB|US)$/i.test(v.lang)) ?? voices[0] ?? null;
}

export function useSpeech(key?: unknown): Speech {
  const [supported, setSupported] = useState(false);
  const [current, setCurrent] = useState(-1);
  const run = useRef(0);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
  }, []);

  const stop = useCallback(() => {
    run.current++;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setCurrent(-1);
  }, []);

  const play = useCallback(
    (sentences: string[]) => {
      if (!("speechSynthesis" in window)) return;
      stop();
      const mine = run.current;
      const voice = pickVoice();
      const parts = sentences.map(speakable).filter(Boolean);
      parts.forEach((text, i) => {
        const u = new SpeechSynthesisUtterance(text);
        if (voice) u.voice = voice;
        u.lang = voice?.lang ?? "en-GB";
        u.rate = 1;
        u.onstart = () => {
          if (run.current === mine) setCurrent(i);
        };
        u.onend = () => {
          if (run.current === mine && i === parts.length - 1) setCurrent(-1);
        };
        u.onerror = () => {
          if (run.current === mine) setCurrent(-1);
        };
        window.speechSynthesis.speak(u);
      });
    },
    [stop],
  );

  // A new answer (or leaving the page) silences the old one.
  useEffect(() => stop, [key, stop]);

  return { supported, speaking: current >= 0, current, play, stop };
}
