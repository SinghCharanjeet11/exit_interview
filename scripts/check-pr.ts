// Before you merge, in CI: check the current pull request and post (or update) one comment.
// Runs in GitHub Actions on `pull_request` with a full-history checkout. Needs GITHUB_TOKEN with
// `pull-requests: write`. Without a token, or outside a pull request, it prints the report instead.
import { readFileSync } from "node:fs";
import {
  checkChange,
  GitHubClient,
  githubSlugOf,
  renderChangeMarkdown,
  runGit,
} from "@exit-interview/core";

const MARKER = "<!-- exit-interview:before-you-merge -->";
const repoDir = process.cwd();
const token = process.env.GITHUB_TOKEN;
const event = process.env.GITHUB_EVENT_PATH
  ? JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"))
  : null;
const pr = event?.pull_request as
  { number: number; base: { sha: string }; head: { sha: string } } | undefined;

const slugEnv = process.env.GITHUB_REPOSITORY?.split("/");
const slug =
  slugEnv?.length === 2
    ? { owner: slugEnv[0]!, repo: slugEnv[1]! }
    : await githubSlugOf(repoDir);

const head = pr?.head.sha ?? "HEAD";
const base = (
  await runGit(repoDir, [
    "merge-base",
    pr?.base.sha ?? process.argv[2] ?? "origin/HEAD",
    head,
  ])
).trim();
const gh = slug ? new GitHubClient(slug.owner, slug.repo, { token }) : null;
const report = await checkChange({ repoDir, base, head, gh, slug });
const body = `${MARKER}\n${renderChangeMarkdown(report, { title: pr ? `Before you merge #${pr.number}` : "Before you merge" })}`;

async function post(
  pr: { number: number },
  token: string,
  slug: { owner: string; repo: string },
) {
  const api = `https://api.github.com/repos/${slug.owner}/${slug.repo}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "exit-interview",
    "Content-Type": "application/json",
  };
  const comments = (await (
    await fetch(`${api}/issues/${pr.number}/comments?per_page=100`, { headers })
  ).json()) as { id: number; body: string }[];
  const mine = Array.isArray(comments)
    ? comments.find((c) => c.body?.startsWith(MARKER))
    : undefined;
  const documented = report.findings.some((f) => f.documented);

  if (!documented && !mine) {
    console.log(
      "No removed line was written for a documented reason. No comment posted.",
    );
    return;
  }
  const res = mine
    ? await fetch(`${api}/issues/comments/${mine.id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ body }),
      })
    : await fetch(`${api}/issues/${pr.number}/comments`, {
        method: "POST",
        headers,
        body: JSON.stringify({ body }),
      });
  if (!res.ok)
    throw new Error(
      `GitHub refused the comment: ${res.status} ${await res.text()}`,
    );
  console.log(
    mine
      ? "Updated the Before you merge comment."
      : "Posted a Before you merge comment.",
  );
}

if (pr && token && slug) await post(pr, token, slug);
else console.log(body);
