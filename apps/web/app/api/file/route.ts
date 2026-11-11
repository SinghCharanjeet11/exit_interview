import { errorResponse, openRepo, parseRepo, readFileLines, UserError } from "@/lib/server/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const params = new URL(req.url).searchParams;
    const { owner, repo } = parseRepo(params.get("repo"));
    const file = params.get("path");
    if (!file) throw new UserError("Choose a file.");
    const dir = await openRepo(owner, repo);
    return Response.json({ path: file, lines: await readFileLines(dir, file) });
  } catch (err) {
    return errorResponse(err);
  }
}
