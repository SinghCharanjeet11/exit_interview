import { heavy, rateLimit } from "@/lib/server/guard";
import { checkRepo, isCached, listFiles, openRepo } from "@/lib/server/engine";
import { errorResponse, ndjson } from "@/lib/server/respond";
import { repoSlug } from "@/lib/server/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/repo?repo=owner/name[&stream=1]
 * Opens a public repository (clone or cached copy) and lists its files. With `stream=1` the
 * response is NDJSON, one line per real stage:
 *   {"stage":"check"} → {"stage":"check","done":true,"sizeKb":…}
 *   {"stage":"clone","cached":…} → {"stage":"clone","done":true}
 *   {"stage":"files","done":true,"count":…} → {"stage":"done","repo":{…}}
 * or {"stage":"error","error":"…"}. Nothing is estimated.
 */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  if (params.get("stream") !== "1") {
    try {
      const { owner, repo } = repoSlug(params.get("repo"));
      rateLimit(req, isCached(owner, repo) ? "read" : "open");
      const dir = await heavy(() => openRepo(owner, repo));
      return Response.json({ owner, repo, ...(await listFiles(dir)) });
    } catch (err) {
      return errorResponse(err);
    }
  }

  return ndjson(async (send) => {
    const { owner, repo } = repoSlug(params.get("repo"));
    const cached = isCached(owner, repo);
    rateLimit(req, cached ? "read" : "open");
    send({ stage: "check" });
    const { sizeKb } = await checkRepo(owner, repo);
    send({ stage: "check", done: true, sizeKb });
    send({ stage: "clone", cached });
    const dir = await heavy(() => openRepo(owner, repo, { checked: true }));
    send({ stage: "clone", done: true, cached });
    const listed = await listFiles(dir);
    send({ stage: "files", done: true, count: listed.files.length });
    send({ stage: "done", repo: { owner, repo, ...listed } });
  }, "Something went wrong while opening the repository. Try again in a moment.");
}
