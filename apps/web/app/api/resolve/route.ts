import { rateLimit } from "@/lib/server/guard";
import { openRepo, resolveLink } from "@/lib/server/engine";
import { errorResponse } from "@/lib/server/respond";
import { blobRest, repoSlug } from "@/lib/server/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/resolve?repo=owner/name&rest={ref}/{path}
 * Github-deep-link spec, Req 3: split a blob link against the clone, and say whether the file and
 * revision it names are the ones the app shows.
 */
export async function GET(req: Request) {
  try {
    const params = new URL(req.url).searchParams;
    const { owner, repo } = repoSlug(params.get("repo"));
    const rest = blobRest(params.get("rest"));
    rateLimit(req, "read");
    const dir = await openRepo(owner, repo);
    return Response.json(await resolveLink(dir, rest));
  } catch (err) {
    return errorResponse(err);
  }
}
