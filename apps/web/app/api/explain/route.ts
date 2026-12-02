import { heavy, jsonBody, rateLimit } from "@/lib/server/guard";
import { explain, openRepo } from "@/lib/server/engine";
import { errorResponse } from "@/lib/server/respond";
import { filePath, lineNumber, question, repoSlug, revision } from "@/lib/server/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/explain  { repo, file, line, question?, rev? }
 * Why a line exists: trace, evidence, answer, verifier. `rev` explains the line as it was at
 * that commit (used for lines a pull request removes).
 */
export async function POST(req: Request) {
  try {
    const body = await jsonBody(req);
    const { owner, repo } = repoSlug(body.repo);
    const file = filePath(body.file);
    const line = lineNumber(body.line);
    const rev = revision(body.rev);
    rateLimit(req, "explain");
    const dir = await openRepo(owner, repo);
    return Response.json(await heavy(() => explain(owner, repo, dir, file, line, question(body.question), rev)));
  } catch (err) {
    return errorResponse(err);
  }
}
