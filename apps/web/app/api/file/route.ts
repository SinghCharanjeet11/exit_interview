import { rateLimit } from "@/lib/server/guard";
import { openRepo, readFileLines } from "@/lib/server/engine";
import { errorResponse } from "@/lib/server/respond";
import { filePath, repoSlug } from "@/lib/server/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/file?repo=owner/name&path=lib/index.js → { path, lines } at HEAD. */
export async function GET(req: Request) {
  try {
    const params = new URL(req.url).searchParams;
    const { owner, repo } = repoSlug(params.get("repo"));
    const file = filePath(params.get("path"));
    rateLimit(req, "read");
    const dir = await openRepo(owner, repo);
    return Response.json({ path: file, lines: await readFileLines(dir, file) });
  } catch (err) {
    return errorResponse(err);
  }
}
