import { heavy, jsonBody, rateLimit } from "@/lib/server/guard";
import { checkCompare, checkPull, openRepo } from "@/lib/server/engine";
import { errorResponse, ndjson } from "@/lib/server/respond";
import { compareRange, pullNumber, repoSlug } from "@/lib/server/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/check  { repo, pr }  or  { repo, compare: "base...head" | compare link }
 * Before you merge (change-check spec, Req 4.3). Input errors answer as plain JSON with a status
 * code; once the work starts the response is NDJSON, one line per stage as it happens:
 *   {"stage":"clone"} {"stage":"fetch","detail":"#35"} {"stage":"diff"} {"stage":"trace","detail":"…"}
 *   {"stage":"reasons"} {"stage":"done","report":{…}}   or   {"stage":"error","error":"…"}
 */
export async function POST(req: Request) {
  let owner: string, repo: string, number: number | null = null, spec: { base: string; head: string } | null = null;
  try {
    rateLimit(req, "check");
    const body = await jsonBody(req);
    ({ owner, repo } = repoSlug(body.repo));
    if (body.compare != null && body.pr == null) spec = compareRange(body.compare);
    else number = pullNumber(body.pr);
  } catch (err) {
    return errorResponse(err);
  }
  return ndjson(async (send) => {
    send({ stage: "clone" });
    const dir = await openRepo(owner, repo);
    const progress = (stage: string, detail?: string) => send({ stage, detail });
    const report = await heavy<object>(() => (spec ? checkCompare(owner, repo, dir, spec, progress) : checkPull(owner, repo, dir, number!, progress)));
    send({ stage: "done", report });
  }, "Something went wrong while checking the pull request. Try again in a moment.");
}
