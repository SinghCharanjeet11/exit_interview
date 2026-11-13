import { checkRepo, errorResponse, isCached, listFiles, openRepo, parseRepo, UserError } from "@/lib/server/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Opens a repository. With `stream=1` the response is NDJSON, one line per real stage:
 *   {"stage":"check"} → {"stage":"check","done":true,"sizeKb":…}
 *   {"stage":"clone","cached":…} → {"stage":"clone","done":true}
 *   {"stage":"files","done":true,"count":…} → {"stage":"done","repo":{…}}
 * or {"stage":"error","error":"…"}. Nothing here is estimated: each line is sent when that
 * step has actually happened.
 */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  if (params.get("stream") !== "1") {
    try {
      const { owner, repo } = parseRepo(params.get("repo"));
      const dir = await openRepo(owner, repo);
      return Response.json({ owner, repo, ...(await listFiles(dir)) });
    } catch (err) {
      return errorResponse(err);
    }
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: object) => controller.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      try {
        const { owner, repo } = parseRepo(params.get("repo"));
        send({ stage: "check" });
        const { sizeKb } = await checkRepo(owner, repo);
        send({ stage: "check", done: true, sizeKb });
        const cached = isCached(owner, repo);
        send({ stage: "clone", cached });
        const dir = await openRepo(owner, repo, { checked: true });
        send({ stage: "clone", done: true, cached });
        const listed = await listFiles(dir);
        send({ stage: "files", done: true, count: listed.files.length });
        send({ stage: "done", repo: { owner, repo, ...listed } });
      } catch (err) {
        const message =
          err instanceof UserError ? err.message : "Something went wrong while opening the repository. Try again in a moment.";
        if (!(err instanceof UserError)) console.error(err);
        send({ stage: "error", error: message });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
