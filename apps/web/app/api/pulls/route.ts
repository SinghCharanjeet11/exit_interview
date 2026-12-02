import { errorResponse, parseRepo, recentPulls } from "@/lib/server/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { owner, repo } = parseRepo(new URL(req.url).searchParams.get("repo"));
    return Response.json({ pulls: await recentPulls(owner, repo) });
  } catch (err) {
    return errorResponse(err);
  }
}
