import { errorResponse, explain, openRepo, parseRepo, parseRev, UserError } from "@/lib/server/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { repo?: string; file?: string; line?: number; question?: string; rev?: string };
    const { owner, repo } = parseRepo(body.repo ?? null);
    if (!body.file) throw new UserError("Choose a file.");
    const line = Number(body.line);
    if (!Number.isInteger(line) || line < 1) throw new UserError("Choose a line.");
    const question = typeof body.question === "string" ? body.question.slice(0, 500) : undefined;
    const rev = parseRev(body.rev);
    const dir = await openRepo(owner, repo);
    return Response.json(await explain(owner, repo, dir, body.file, line, question, rev));
  } catch (err) {
    return errorResponse(err);
  }
}
