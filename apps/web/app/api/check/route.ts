import { heavy, jsonBody, rateLimit } from "@/lib/server/guard";
import { checkPull, openRepo } from "@/lib/server/engine";
import { errorResponse, ndjson } from "@/lib/server/respond";
import { pullNumber, repoSlug } from "@/lib/server/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/check  { repo, pr }
 * Before you merge (change-check spec, Req 4.3). Input errors answer as plain JSON with a status
 * code; once the work starts the response is NDJSON, one line per stage as it happens:
 *   {"stage":"clone"} {"stage":"fetch","detail":"#35"} {"stage":"diff"} {"stage":"trace","detail":"…"}
 *   {"stage":"reasons"} {"stage":"done","report":{…}}   or   {"stage":"error","error":"…"}
 */
export async function POST(req: Request) {
  let owner: string, repo: string, number: number;
  try {
    rateLimit(req, "check");
    const body = await jsonBody(req);
    ({ owner, repo } = repoSlug(body.repo));
    number = pullNumber(body.pr);
  } catch (err) {
    return errorResponse(err);
  }
  return ndjson(async (send) => {
    send({ stage: "clone" });
    const dir = await openRepo(owner, repo);
    const report = await heavy(() => checkPull(owner, repo, dir, number, (stage, detail) => send({ stage, detail })));
    send({ stage: "done", report });
  }, "Something went wrong while checking the pull request. Try again in a moment.");
}
