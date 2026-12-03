import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface GhUser {
  login: string;
}
export interface GhPull {
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  user: GhUser | null;
  created_at: string;
  merged_at?: string | null;
}
export interface GhComment {
  id: number;
  body: string | null;
  html_url: string;
  user: GhUser | null;
  created_at: string;
  path?: string;
}
export interface GhReview {
  id: number;
  body: string | null;
  html_url: string;
  user: GhUser | null;
  submitted_at: string | null;
  state: string;
}
export interface GhIssue {
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  user: GhUser | null;
  created_at: string;
  pull_request?: unknown;
}

export interface GitHubClientOptions {
  token?: string;
  /** Directory for the on-disk response cache. Omit to cache in memory only. */
  cacheDir?: string;
  fetchImpl?: typeof fetch;
  baseUrl?: string;
  /** Longest wait for one response; default GITHUB_TIMEOUT_MS. */
  timeoutMs?: number;
}

/**
 * Every GitHub call goes through here (Req 3.4, 3.5): responses are cached in memory
 * and on disk, and failures return null instead of throwing.
 */
/** Longest wait for one GitHub API response. */
export const GITHUB_TIMEOUT_MS = 10_000;

export class GitHubClient {
  readonly owner: string;
  readonly repo: string;
  rateLimited = false;
  requests = 0;
  private mem = new Map<string, unknown>();
  private opts: GitHubClientOptions;

  constructor(owner: string, repo: string, opts: GitHubClientOptions = {}) {
    this.owner = owner;
    this.repo = repo;
    this.opts = opts;
  }

  private cachePath(key: string): string | null {
    if (!this.opts.cacheDir) return null;
    const hash = createHash("sha1").update(key).digest("hex");
    return path.join(this.opts.cacheDir, "github", `${hash}.json`);
  }

  async get<T>(apiPath: string): Promise<T | null> {
    const key = `/repos/${this.owner}/${this.repo}${apiPath}`;
    if (this.mem.has(key)) return this.mem.get(key) as T | null;

    const file = this.cachePath(key);
    if (file) {
      try {
        const cached = JSON.parse(await readFile(file, "utf8")) as T;
        this.mem.set(key, cached);
        return cached;
      } catch {
        /* not cached yet */
      }
    }
    if (this.rateLimited) return null;

    const fetchImpl = this.opts.fetchImpl ?? fetch;
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "exit-interview",
    };
    if (this.opts.token) headers.Authorization = `Bearer ${this.opts.token}`;

    let data: T | null = null;
    try {
      this.requests++;
      // A stalled response must not hold a request (or an MCP call) open: give up after
      // GITHUB_TIMEOUT_MS and answer from what was read, as for any other failed read.
      const res = await fetchImpl(`${this.opts.baseUrl ?? "https://api.github.com"}${key}`, { headers, signal: AbortSignal.timeout(this.opts.timeoutMs ?? GITHUB_TIMEOUT_MS) });
      if (res.status === 403 || res.status === 429) {
        if (res.headers.get("x-ratelimit-remaining") === "0" || res.status === 429) this.rateLimited = true;
        return null;
      }
      if (!res.ok) {
        this.mem.set(key, null);
        return null;
      }
      data = (await res.json()) as T;
    } catch {
      return null;
    }

    this.mem.set(key, data);
    if (file) {
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, JSON.stringify(data));
    }
    return data;
  }

  pullsForCommit(sha: string) {
    return this.get<GhPull[]>(`/commits/${sha}/pulls`);
  }
  pull(n: number) {
    return this.get<GhPull>(`/pulls/${n}`);
  }
  reviews(n: number) {
    return this.get<GhReview[]>(`/pulls/${n}/reviews?per_page=100`);
  }
  reviewComments(n: number) {
    return this.get<GhComment[]>(`/pulls/${n}/comments?per_page=100`);
  }
  issue(n: number) {
    return this.get<GhIssue>(`/issues/${n}`);
  }
  issueComments(n: number) {
    return this.get<GhComment[]>(`/issues/${n}/comments?per_page=100`);
  }
}
