import "server-only";

/** An error whose message is safe to show to the person who made the request. */
export class UserError extends Error {
  constructor(
    message: string,
    public status = 400,
    public headers: Record<string, string> = {},
  ) {
    super(message);
  }
}

const GENERIC = "Something went wrong while reading the history. Try again in a moment.";

/**
 * Turn any thrown value into a JSON error response. Only UserError messages and the engine's
 * own input errors reach the client; anything else is logged on the server and replaced with a
 * generic sentence, so stack traces, paths and git output never leak.
 */
export function errorResponse(err: unknown): Response {
  if (err instanceof UserError) return Response.json({ error: err.message }, { status: err.status, headers: err.headers });
  const e = err as { code?: string; message?: string };
  if (e?.code === "LINE_OUT_OF_RANGE" || e?.code === "PATH_OUTSIDE_REPO" || e?.code === "FILE_NOT_FOUND") {
    return Response.json({ error: e.message }, { status: 400 });
  }
  console.error(err);
  return Response.json({ error: GENERIC }, { status: 500 });
}

export type Send = (event: object) => void;

/**
 * Newline-delimited JSON stream: one line per real stage of a long operation, then either
 * {"stage":"done",…} or {"stage":"error","error":"…"}. Errors follow the same rules as errorResponse.
 */
export function ndjson(work: (send: Send) => Promise<void>, fallback = GENERIC): Response {
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send: Send = (o) => controller.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      try {
        await work(send);
      } catch (err) {
        const message = err instanceof UserError ? err.message : fallback;
        if (!(err instanceof UserError)) console.error(err);
        send({ stage: "error", error: message, ...(err instanceof UserError ? { status: err.status } : {}) });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
