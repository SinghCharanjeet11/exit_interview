/** One line that exists at the base revision and is removed or replaced by a change. */
export interface RemovedLine {
  /** Path at the base revision. */
  file: string;
  /** 1-based line number at the base revision. */
  line: number;
  text: string;
  /** True when the same hunk also adds lines (the line was rewritten, not just deleted). */
  replaced: boolean;
}

const HUNK = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

/** Strip git's "a/" prefix and C-style quoting from a diff header path. */
function headerPath(raw: string, prefix: "a/" | "b/"): string | null {
  let p = raw.trim();
  if (p === "/dev/null") return null;
  if (p.startsWith('"') && p.endsWith('"')) {
    p = p
      .slice(1, -1)
      .replace(/\\t/g, "\t")
      .replace(/\\n/g, "\n")
      .replace(/\\(["\\])/g, "$1");
  }
  return p.startsWith(prefix) ? p.slice(prefix.length) : p;
}

/**
 * Read removed lines, with their base-side line numbers, from `git diff -U0` output
 * produced with `--src-prefix=a/ --dst-prefix=b/`. Pure: property-tested in diff.prop.test.ts.
 * Requirements 1.3, 1.4 of the change-check spec.
 */
export function parseRemovedLines(diff: string): RemovedLine[] {
  const out: RemovedLine[] = [];
  let file: string | null = null;
  let baseLine = 0;
  let hunkHasAdds = false;
  let hunkStart = -1;
  let inHunk = false;

  const closeHunk = () => {
    if (hunkStart >= 0 && hunkHasAdds) for (let i = hunkStart; i < out.length; i++) out[i]!.replaced = true;
    hunkStart = -1;
    hunkHasAdds = false;
    inHunk = false;
  };

  for (const rawLine of diff.split("\n")) {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    if (line.startsWith("diff --git ")) {
      closeHunk();
      file = null;
      continue;
    }
    if (!inHunk && line.startsWith("--- ")) {
      file = headerPath(line.slice(4), "a/");
      continue;
    }
    if (!inHunk && line.startsWith("+++ ")) continue;
    const h = HUNK.exec(line);
    if (h) {
      closeHunk();
      inHunk = true;
      hunkStart = out.length;
      // With -U0 a pure insertion reports the line *before* it ("-12,0"), so nothing is removed.
      baseLine = Number(h[1]);
      continue;
    }
    if (!inHunk) continue;
    if (line.startsWith("-")) {
      if (file !== null) out.push({ file, line: baseLine, text: line.slice(1), replaced: false });
      baseLine++;
    } else if (line.startsWith("+")) {
      hunkHasAdds = true;
    } else if (line.startsWith("\\")) {
      /* "\ No newline at end of file" */
    } else if (line.startsWith(" ")) {
      baseLine++; // context line, only present when the diff was not made with -U0
    } else {
      closeHunk();
    }
  }
  closeHunk();
  return out;
}

const GENERATED = [
  /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb|Cargo\.lock|Gemfile\.lock|poetry\.lock|composer\.lock|go\.sum)$/i,
  /(^|\/)(dist|build|out|coverage|vendor|node_modules|\.next)\//i,
  /\.min\.(js|css)$/i,
  /\.(map|snap|svg|png|jpe?g|gif|webp|ico|pdf|woff2?|ttf)$/i,
  /(^|\/)(CHANGELOG|HISTORY|CHANGES)(\.md)?$/i,
];

/** Lock files, build output, minified code, snapshots and changelogs carry no design intent (Req 1.4). */
export function isGeneratedPath(file: string): boolean {
  return GENERATED.some((re) => re.test(file));
}

/** Blank lines, lone braces and punctuation are never worth a warning (Req 2.4). */
export function isTrivialLine(text: string): boolean {
  const t = text.trim();
  return t.length === 0 || /^[\s{}()[\];,.:<>/*#'"`-]*$/.test(t) || /^(\/\/|#|\*|\/\*|<!--)\s*$/.test(t);
}

export type FileArea = "code" | "test" | "docs" | "config";

/** Rough role of a file, used to rank warnings: code first, then tests, config and docs. */
export function fileArea(file: string): FileArea {
  const f = file.toLowerCase();
  if (/\.(md|mdx|markdown|rst|txt|adoc)$/.test(f) || /(^|\/)(docs?|documentation)\//.test(f) || /(^|\/)(license|authors|contributing)/.test(f)) return "docs";
  if (/(^|\/)(test|tests|__tests__|spec|specs|e2e)\//.test(f) || /\.(test|spec)\.[a-z0-9]+$/.test(f)) return "test";
  if (/\.(json|ya?ml|toml|ini|cfg|lock)$/.test(f) || /(^|\/)\.[^/]+rc(\.[a-z]+)?$/.test(f) || /(^|\/)(dockerfile|makefile)$/.test(f)) return "config";
  return "code";
}
