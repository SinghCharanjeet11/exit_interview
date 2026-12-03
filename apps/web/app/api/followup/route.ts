import { heavy, jsonBody, rateLimit } from "@/lib/server/guard";
import { followUp, openRepo } from "@/lib/server/engine";
import { errorResponse, UserError } from "@/lib/server/respond";
import { earlierQuestions, endLine, filePath, followUpIntent, lineNumber, question, repoSlug, revision } from "@/lib/server/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/followup  { repo, file, line, endLine?, rev?, intent, question?, earlier? }
 * Follow-up spec: one follow-up about the same lines, answered from their history. `earlier`
 * holds the questions asked so far (at most four), never earlier replies. Nothing is stored.
 */
export async function POST(req: Request) {
  try {
    rateLimit(req, "followup");
    const body = await jsonBody(req);
    const { owner, repo } = repoSlug(body.repo);
    const file = filePath(body.file);
    const line = lineNumber(body.line);
    const rev = revision(body.rev);
    const end = endLine(body.endLine, line);
    const intent = followUpIntent(body.intent);
    const q = intent === "question" ? question(body.question) : undefined;
    if (intent === "question" && !q) throw new UserError("Type a question first.");
    const earlier = earlierQuestions(body.earlier);
    const dir = await openRepo(owner, repo);
    return Response.json(await heavy(() => followUp(owner, repo, dir, { file, line, endLine: end, rev, intent, question: q, earlier })));
  } catch (err) {
    return errorResponse(err);
  }
}
