import { errorResponse, listFiles, openRepo, parseRepo } from "@/lib/server/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { owner, repo } = parseRepo(new URL(req.url).searchParams.get("repo"));
    const dir = await openRepo(owner, repo);
    return Response.json({ owner, repo, ...(await listFiles(dir)) });
  } catch (err) {
    return errorResponse(err);
  }
}
