/**
 * Safe Markdown from repository text. Commit messages, issue titles, author names and code are
 * written by anyone who can push a commit or open an issue, and the GitHub Action posts our
 * Markdown as a pull request comment. Untrusted text must not be able to:
 *  - @mention people or teams (the bot would ping them),
 *  - cross-reference issues (#12, GH-12, owner/repo#12), which adds "mentioned" events to them,
 *  - add links, images, HTML or formatting of its own,
 *  - close a code block early and write Markdown after it.
 * Pure and dependency-free, so the web client can use it too.
 */

/** Zero-width space, written as a code so it is visible in review. */
const ZWSP = String.fromCharCode(0x200b);

/** Untrusted text for inline use: one line, Markdown-escaped, no mentions or issue references. */
export function mdText(input: string): string {
  return (
    String(input ?? "")
      .replace(/[\r\n\t]+/g, " ")
      // Escape the characters that start Markdown or HTML syntax. With "[" and "]" escaped there
      // can be no link or image, so "(", ")" and "!" can stay readable.
      .replace(/[\\`*_[\]<>|~]/g, (c) => `\\${c}`)
      // A leading "#", "+", "-", "=" or "1." could start a heading or list once on its own line.
      .replace(/^(\s*)([#+=-]|\d+\.)/, (_m, sp: string, c: string) => `${sp}\\${c}`)
      // @user and @org/team: a zero-width space after "@" stops GitHub from notifying anyone.
      .replace(/@(?=[A-Za-z0-9])/g, `@${ZWSP}`)
      // #12, GH-12 and owner/repo#12 create cross-references.
      .replace(/#(?=\d)/g, `#${ZWSP}`)
      .replace(/\b(GH)-(?=\d)/gi, `$1${ZWSP}-`)
  );
}

/** A fenced code block that the content can't close: the fence is longer than any backtick run inside. */
export function mdFence(lines: string | readonly string[], indent = ""): string[] {
  const body = (typeof lines === "string" ? lines.split("\n") : [...lines]).map((l) => l.replace(/\r/g, ""));
  const longest = Math.max(0, ...body.map((l) => Math.max(0, ...(l.match(/`+/g) ?? []).map((r) => r.length))));
  const fence = "`".repeat(Math.max(3, longest + 1));
  return [`${indent}${fence}`, ...body.map((l) => `${indent}${l}`), `${indent}${fence}`];
}

/** Inline code that the content can't close. */
export function mdCode(input: string): string {
  const s = String(input ?? "").replace(/[\r\n]+/g, " ");
  const longest = Math.max(0, ...(s.match(/`+/g) ?? []).map((r) => r.length));
  const tick = "`".repeat(longest + 1);
  const pad = s.startsWith("`") || s.endsWith("`") ? " " : "";
  return `${tick}${pad}${s}${pad}${tick}`;
}

const SAFE_URL = /^https:\/\/[^\s()<>]+$/;

/**
 * A link with an untrusted label (a title, a quote). Only https targets are linked; anything else
 * becomes plain text. Labels we build ourselves, like "#12" or a commit id, use mdRef instead.
 */
export function mdLink(label: string, url: string | undefined | null): string {
  // Inside [...] a leading "#" or "1." can't start a block, so that one escape isn't needed.
  const text = mdText(label).replace(/^\\(?=[#+=-]|\d)/, "");
  return url && SAFE_URL.test(url) ? `[${text}](${url})` : text;
}

/** A link whose label we wrote (an issue number, a short commit id, a source id). Only the URL is checked. */
export function mdRef(label: string | number, url: string | undefined | null): string {
  const text = String(label);
  return url && SAFE_URL.test(url) ? `[${text}](${url})` : text;
}
