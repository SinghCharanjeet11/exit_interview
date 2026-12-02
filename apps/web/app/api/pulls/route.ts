import { rateLimit } from "@/lib/server/guard";
import { recentPulls } from "@/lib/server/engine";
import { errorResponse } from "@/lib/server/respond";
import { repoSlug } from "@/lib/server/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/pulls?repo=owner/name → the 12 most recently updated pull requests. */
export async function GET(req: Request) {
  try {
    const { owner, repo } = repoSlug(new URL(req.url).searchParams.get("repo"));
    rateLimit(req, "read");
    return Response.json({ pulls: await recentPulls(owner, repo) });
  } catch (err) {
    return errorResponse(err);
  }
}
