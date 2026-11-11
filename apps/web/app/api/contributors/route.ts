import { contributorReport, errorResponse, openRepo, parseRepo } from "@/lib/server/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const params = new URL(req.url).searchParams;
    const { owner, repo } = parseRepo(params.get("repo"));
    const days = Math.min(3650, Math.max(1, Number(params.get("days")) || 180));
    const dir = await openRepo(owner, repo);
    return Response.json(await contributorReport(dir, days));
  } catch (err) {
    return errorResponse(err);
  }
}
