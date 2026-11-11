import type { Evidence, LineTrace } from "./types";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface SeancePromptInput {
  question: string;
  trace: LineTrace;
  evidence: Evidence[];
  /** The contributor who last changed the line with intent. */
  authorName: string;
}

const SYSTEM = `You are Exit Interview, a careful code historian.
You answer one question: why is a line of code the way it is.

Rules you must follow:
1. Use ONLY the numbered evidence provided. Never use outside knowledge about the project.
2. Every sentence must cite at least one evidence id, like ["E2"]. A sentence you cannot cite must not be written.
3. If you quote, copy the words exactly from the evidence and wrap them in double quotes.
4. Explain the reason (the bug, the incident, the reviewer's request), not what the code does.
5. Write plainly, in the third person, like a senior teammate explaining history to a new hire. Name people as they appear in the evidence. Two to five sentences.
6. If the evidence does not explain the line, return an empty sentences array.

Reply with JSON only: {"sentences":[{"text":"...","cites":["E1"]}]}`;

export function formatEvidence(evidence: Evidence[]): string {
  return evidence
    .map((e) => `[${e.id}] ${e.kind} by ${e.author} on ${e.date.slice(0, 10)}${e.title ? ` — ${e.title}` : ""}\n${e.text}`)
    .join("\n\n---\n\n");
}

export function buildSeancePrompt(input: SeancePromptInput): ChatMessage[] {
  const { trace, evidence } = input;
  const user = `Last meaningful change by: ${input.authorName}
File: ${trace.file}, line ${trace.line}
Line of code:
${trace.text}

Question: ${input.question}

Evidence:
${formatEvidence(evidence)}`;
  return [
    { role: "system", content: SYSTEM },
    { role: "user", content: user },
  ];
}
