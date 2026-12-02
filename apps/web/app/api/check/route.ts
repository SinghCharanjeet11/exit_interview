import { checkPull, openRepo, parseRepo, UserError } from "@/lib/server/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Change check for a pull request (change-check spec, Req 4.3). The response is NDJSON, one line
 * per stage as it actually happens:
 *   {"stage":"clone"} {"stage":"fetch","detail":"#35"} {"stage":"diff"} {"stage":"trace","detail":"12 lines in 2 files"}
 *   {"stage":"reasons"} {"stage":"done","report":{…}}   or   {"stage":"error","error":"…"}
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { repo?: string; pr?: number | string };
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: object) => controller.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      try {
        const { owner, repo } = parseRepo(body.repo ?? null);
        const number = Number(String(body.pr ?? "").replace(/^#/, ""));
        if (!Number.isSafeInteger(number) || number < 1) throw new UserError("Give a pull request number, for example 35.");
        send({ stage: "clone" });
        const dir = await openRepo(owner, repo);
        const report = await checkPull(owner, repo, dir, number, (stage, detail) => send({ stage, detail }));
        send({ stage: "done", report });
      } catch (err) {
        const message = err instanceof UserError ? err.message : "Something went wrong while checking the pull request. Try again in a moment.";
        if (!(err instanceof UserError)) console.error(err);
        send({ stage: "error", error: message });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
