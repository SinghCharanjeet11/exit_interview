import { parseGitHubUrl } from "@exit-interview/core/links";
import type { View } from "@/lib/app-types";

/** What to open for something pasted into the repository box or passed as ?open= (github-deep-link spec, Req 1–2). */
export interface OpenPlan {
  repo: string;
  view: View;
  pr?: number;
  compare?: string;
  /** "{ref}/{path}" from a file link; /api/resolve splits it against the clone. */
  rest?: string;
  line?: number;
  end?: number;
}

/** "github.com/a/b" without a scheme, and "www." links, are treated as https. */
function asUrl(input: string): string {
  const t = input.trim();
  if (/^(www\.)?github\.com\//i.test(t)) return `https://${t}`;
  return t;
}

export function planOpen(input: string): OpenPlan | null {
  const t = input.trim();
  const short = /^([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100})(?:#(\d{1,9}))?$/.exec(t.replace(/\.git$/, ""));
  if (short) {
    const repo = `${short[1]}/${short[2]}`;
    return short[3] ? { repo, view: "change", pr: Number(short[3]) } : { repo, view: "explain" };
  }
  const link = parseGitHubUrl(asUrl(t));
  if (!link) return null;
  const repo = `${link.owner}/${link.repo}`;
  switch (link.kind) {
    case "repo":
      return { repo, view: "explain" };
    case "pull":
      return { repo, view: "change", pr: link.number };
    case "compare":
      return { repo, view: "change", compare: `${link.base}...${link.head}` };
    case "file":
      return { repo, view: "explain", rest: link.rest, line: link.line ?? undefined, end: link.endLine ?? undefined };
  }
}

/** The page address that opens a GitHub link in the app. */
export function openHref(githubUrl: string): string {
  return `/app?open=${encodeURIComponent(githubUrl)}`;
}
