// Before you merge, in CI: check the current pull request, write a job summary, and post (or
// update) one comment when history gives a reason to look again.
//
// Runs in GitHub Actions on `pull_request` with a full-history checkout. Needs GITHUB_TOKEN with
// `pull-requests: write` to comment. Pull requests from forks get a read-only token: then the
// report goes to the job summary only, and the job still passes. Outside Actions it prints the
// report. Warnings are advice: the job passes unless EXIT_INTERVIEW_FAIL_ON=high is set and a
// high-priority warning was found.
import { appendFileSync, readFileSync } from "node:fs";
import { checkChange, GitHubClient, githubSlugOf, renderChangeMarkdown, runGit } from "@exit-interview/core";

const MARKER = "<!-- exit-interview:before-you-merge -->";
const repoDir = process.cwd();
const token = process.env.GITHUB_TOKEN;
const event = process.env.GITHUB_EVENT_PATH ? JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8")) : null;
const pr = event?.pull_request as
  | { number: number; base: { sha: string; repo?: { full_name?: string } }; head: { sha: string; repo?: { full_name?: string } } }
  | undefined;

const slugEnv = process.env.GITHUB_REPOSITORY?.split("/");
const slug = slugEnv?.length === 2 ? { owner: slugEnv[0]!, repo: slugEnv[1]! } : await githubSlugOf(repoDir);
const fromFork = !!pr?.head.repo?.full_name && !!pr.base.repo?.full_name && pr.head.repo.full_name !== pr.base.repo.full_name;

/** GitHub Actions workflow commands: shown as annotations on the run. */
const notice = (kind: "notice" | "warning", message: string) => console.log(`::${kind}::${message.replace(/\r?\n/g, " ")}`);

const head = pr?.head.sha ?? "HEAD";
const base = (await runGit(repoDir, ["merge-base", pr?.base.sha ?? process.argv[2] ?? "origin/HEAD", head])).trim();
const gh = slug ? new GitHubClient(slug.owner, slug.repo, { token }) : null;
const report = await checkChange({ repoDir, base, head, gh, slug, extraIgnore: (process.env.OPT_OUT_LIST ?? "").split(",") });
const markdown = renderChangeMarkdown(report, { title: pr ? `Before you merge #${pr.number}` : "Before you merge" });
const body = `${MARKER}\n${markdown}`;
const documented = report.findings.filter((f) => f.documented);
const high = documented.filter((f) => f.priority === "high");

// The job summary always gets the report, whatever happens with the comment.
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown + "\n");
if (report.coverage.historyLimited) notice("warning", "Shallow checkout: older reasons may be missing. Use actions/checkout with fetch-depth: 0.");

async function post(prNumber: number, tok: string, s: { owner: string; repo: string }): Promise<void> {
  const api = `https://api.github.com/repos/${s.owner}/${s.repo}`;
  const headers = {
    Authorization: `Bearer ${tok}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "exit-interview",
    "Content-Type": "application/json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const list = await fetch(`${api}/issues/${prNumber}/comments?per_page=100`, { headers });
  const comments = list.ok ? ((await list.json()) as { id: number; body?: string; user?: { type?: string } }[]) : [];
  const mine = comments.find((c) => c.body?.startsWith(MARKER) && (c.user?.type ?? "Bot") === "Bot");

  if (!documented.length && !mine) {
    console.log("No historical warning found. No comment posted; the job summary has the details.");
    return;
  }
  const res = mine
    ? await fetch(`${api}/issues/comments/${mine.id}`, { method: "PATCH", headers, body: JSON.stringify({ body }) })
    : await fetch(`${api}/issues/${prNumber}/comments`, { method: "POST", headers, body: JSON.stringify({ body }) });
  if (!res.ok) {
    // A read-only token (a fork, or no `pull-requests: write`), a bad token or a GitHub outage:
    // the comment is a convenience and the job summary is the record, so the job doesn't fail.
    notice("warning", `Couldn't comment on the pull request (GitHub answered ${res.status}). The report is in the job summary.`);
    return;
  }
  console.log(mine ? "Updated the Before you merge comment." : "Posted a Before you merge comment.");
}

if (pr && token && slug && !fromFork) await post(pr.number, token, slug);
else {
  if (fromFork) notice("notice", "Pull request from a fork: the report is in the job summary instead of a comment.");
  console.log(body);
}

if (high.length) notice("warning", `${high.length} high-priority warning${high.length === 1 ? "" : "s"}: lines written on purpose are removed or rewritten.`);
if (process.env.EXIT_INTERVIEW_FAIL_ON === "high" && high.length) process.exit(1);
