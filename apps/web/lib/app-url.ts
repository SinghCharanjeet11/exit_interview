import type { View } from "@/lib/app-types";

export interface AppLocation {
  repo?: string | null;
  file?: string | null;
  line?: number | null;
  /** Last line of a range (Shift-click). */
  end?: number | null;
  view?: View | null;
  pr?: number | null;
  /** "base...head" for a compare check. */
  compare?: string | null;
}

/** Encode a query value but keep "/" readable: slashes are allowed in a query string (RFC 3986). */
const readable = (v: string) => encodeURIComponent(v).replace(/%2F/gi, "/");

/**
 * The app's address for what is on screen, in a fixed order and without %2F noise:
 * /app?repo=expressjs/cors&file=lib/index.js&line=12
 */
export function appUrl(loc: AppLocation): string {
  const parts: string[] = [];
  if (loc.repo) parts.push(`repo=${readable(loc.repo)}`);
  if (loc.file) parts.push(`file=${readable(loc.file)}`);
  if (loc.line) parts.push(`line=${loc.line}`);
  if (loc.line && loc.end && loc.end > loc.line) parts.push(`end=${loc.end}`);
  if (loc.view && loc.view !== "explain") parts.push(`view=${loc.view}`);
  if (loc.view === "change" && loc.compare) parts.push(`compare=${readable(loc.compare)}`);
  else if (loc.view === "change" && loc.pr) parts.push(`pr=${loc.pr}`);
  return parts.length ? `/app?${parts.join("&")}` : "/app";
}

/** The tab title for what is on screen. The short file name comes first, so it survives a narrow tab. */
export function appTitle(loc: AppLocation): string {
  const name = loc.file ? loc.file.slice(loc.file.lastIndexOf("/") + 1) : null;
  const where =
    loc.view === "change"
      ? loc.compare
        ? `Before you merge ${loc.compare}`
        : loc.pr
          ? `Before you merge #${loc.pr}`
          : "Before you merge"
      : loc.view === "risk"
        ? "Knowledge at risk"
        : loc.view === "people"
          ? "People"
          : name
            ? loc.line
              ? loc.end && loc.end > loc.line
                ? `${name}, lines ${loc.line}–${loc.end}`
                : `${name}, line ${loc.line}`
              : name
            : null;
  return [where, loc.repo].filter(Boolean).join(" · ") || "Explain any line of code";
}
