import { mdCode, mdFence, mdLink, mdText } from "./markdown";
import { EVIDENCE_LABEL } from "./risk";
import type { FollowUpResult } from "./followup";
import type { SeanceResult } from "./seance";

export const SILENT_ANSWER = "No commit, review or issue explains this yet. Rather than guess, Exit Interview says nothing.";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthYear = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

/**
 * An answer as Markdown for chat (MCP) and the terminal (CLI): the code, the evidence label and
 * its reason, the cited sentences, what history can't tell, and every source with why it is
 * there. Built only from the result's fields, so it says exactly what the web app says. Quotes,
 * model sentences, names and titles are untrusted, so they are escaped (markdown.ts).
 */
export function renderAnswerMarkdown(r: SeanceResult): string {
  const { trace, assessment: a } = r;
  const where = trace.endLine ? `${trace.file}:${trace.line}-${trace.endLine}` : `${trace.file}:${trace.line}`;
  const out = [`### Why ${mdCode(where)} is written this way`, "", ...mdFence(trace.text), ""];
  if (trace.latest) out.push(`Last changed with intent by **${mdText(trace.latest.authorName)}** in ${monthYear(trace.latest.date)} (\`${trace.latest.sha.slice(0, 7)}\`).`, "");
  out.push(`**${EVIDENCE_LABEL[a.quality]}.** ${a.reason}`, "");
  if (r.answer.silent) out.push(`_${SILENT_ANSWER}_`);
  else
    for (const s of r.answer.sentences) {
      out.push(`- ${s.kind === "interpretation" ? "_Interpretation:_ " : ""}${mdText(s.text)} ${s.cites.map((c) => `\\[${c}\\]`).join("")}`.trimEnd());
    }
  if (a.unknowns.length) {
    out.push("", "**What history can't tell:**");
    for (const u of a.unknowns) out.push(`- ${u}`);
  }
  if (r.evidence.length) {
    out.push("", "**Sources:**");
    for (const e of r.evidence) {
      out.push(`- \\[${e.id}\\] ${e.kind} by ${mdText(e.author)}, ${e.date.slice(0, 10)}: ${mdLink(e.title ?? e.url, e.url)}${e.basis ? `. ${mdText(e.basis)}` : ""}`);
    }
  }
  out.push(
    "",
    r.mode === "model"
      ? `_Written by a language model from the sources above, then checked: ${r.answer.removed ? `${r.answer.removed} unsupported sentence${r.answer.removed === 1 ? "" : "s"} removed` : "every sentence cites a source"}._`
      : "_Built from public history without a language model. Quotes are word for word._",
  );
  return out.join("\n");
}

/**
 * Follow-up spec, Req 5.1: one follow-up as Markdown for chat (MCP) and the terminal (CLI),
 * escaped like the first answer. Only the sources this reply cites are listed.
 */
export function renderFollowUpMarkdown(r: FollowUpResult, where: string): string {
  const out = [`### ${mdText(r.asked)}`, "", `_About ${mdCode(where)}._`, ""];
  if (r.related) out.push("_History doesn't answer this directly. These passages mention the same things:_", "");
  if (r.answer.silent) out.push(`_${mdText(r.note ?? "History doesn't say.")}_`);
  else
    for (const s of r.answer.sentences) {
      out.push(`- ${s.kind === "interpretation" ? "_Interpretation:_ " : ""}${mdText(s.text)} ${s.cites.map((c) => `\[${c}\]`).join("")}`.trimEnd());
    }
  if (r.evidence.length) {
    const fresh = new Set(r.newIds);
    out.push("", "**Sources:**");
    for (const e of r.evidence) {
      out.push(`- \[${e.id}\] ${e.kind} by ${mdText(e.author)}, ${e.date.slice(0, 10)}: ${mdLink(e.title ?? e.url, e.url)}${fresh.has(e.id) ? " _(new)_" : ""}`);
    }
  }
  if (r.rateLimited) out.push("", "_GitHub's rate limit was reached, so some discussion may be missing._");
  out.push(
    "",
    r.mode === "model"
      ? `_Written by a language model from the history of these lines, then checked${r.answer.removed ? `: ${r.answer.removed} unsupported sentence${r.answer.removed === 1 ? "" : "s"} removed` : ""}._`
      : "_Built from public history without a language model. Quotes are word for word._",
  );
  return out.join("\n");
}
