import { heavy, rateLimit } from "@/lib/server/guard";
import { contributorReport, openRepo } from "@/lib/server/engine";
import { errorResponse } from "@/lib/server/respond";
import { days, repoSlug } from "@/lib/server/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/contributors?repo=owner/name[&days=180] → contributors and knowledge at risk. */
export async function GET(req: Request) {
  try {
    const params = new URL(req.url).searchParams;
    const { owner, repo } = repoSlug(params.get("repo"));
    rateLimit(req, "read");
    const dir = await openRepo(owner, repo);
    return Response.json(await heavy(() => contributorReport(dir, days(params.get("days")))));
  } catch (err) {
    return errorResponse(err);
  }
}
