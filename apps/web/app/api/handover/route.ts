import { heavy, rateLimit } from "@/lib/server/guard";
import { handoverNote, openRepo } from "@/lib/server/engine";
import { errorResponse } from "@/lib/server/respond";
import { days, personName, repoSlug } from "@/lib/server/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/handover?repo=owner/name&person=Name[&days=180] → a cited handover note (handover spec, Req 3). */
export async function GET(req: Request) {
  try {
    const params = new URL(req.url).searchParams;
    const { owner, repo } = repoSlug(params.get("repo"));
    const person = personName(params.get("person"));
    rateLimit(req, "handover");
    const dir = await openRepo(owner, repo);
    return Response.json(await heavy(() => handoverNote(owner, repo, dir, person, days(params.get("days")))));
  } catch (err) {
    return errorResponse(err);
  }
}
