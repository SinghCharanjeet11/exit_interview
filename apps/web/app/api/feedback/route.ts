import { jsonBody, rateLimit } from "@/lib/server/guard";
import { recordFeedback } from "@/lib/server/engine";
import { errorResponse } from "@/lib/server/respond";
import { commitSha, feedbackTarget, policyVersion, repoSlug, shortText, verdict } from "@/lib/server/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/feedback  { repo, target, commit, policy, verdict, reason? }
 * Range-and-compare spec, Req 3: reviewer feedback on one warning. Stored as one JSON line with
 * exactly these fields and the time; no address, no code, no names.
 */
export async function POST(req: Request) {
  try {
    rateLimit(req, "feedback");
    const body = await jsonBody(req, 2_048);
    const { owner, repo } = repoSlug(body.repo);
    await recordFeedback({
      repo: `${owner}/${repo}`,
      target: feedbackTarget(body.target),
      commit: commitSha(body.commit),
      policy: policyVersion(body.policy),
      verdict: verdict(body.verdict),
      reason: shortText(body.reason),
    });
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
