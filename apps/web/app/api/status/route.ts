import { rateLimit } from "@/lib/server/guard";
import { errorResponse } from "@/lib/server/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/status
 * Requirements 1.1–1.4: report which answer mode is active without leaking any secrets.
 * Uses the shared "read" rate-limit bucket; answers 405 to every other method.
 */
export async function GET(req: Request) {
  try {
    rateLimit(req, "read");
  } catch (err) {
    return errorResponse(err);
  }

  const model = process.env.LLM_MODEL?.trim() || null;
  const configured = !!(
    process.env.LLM_BASE_URL?.trim() &&
    process.env.LLM_API_KEY?.trim() &&
    model
  );

  // Req 1.2: never include the key, base URL, or any part of them.
  return Response.json({
    model: {
      configured,
      name: configured ? model : null,
    },
    github: {
      token: !!process.env.GITHUB_TOKEN?.trim(),
    },
  });
}

// Req 1.4: answer 405 to every method other than GET.
export async function POST() {
  return new Response(null, { status: 405, headers: { Allow: "GET" } });
}
export async function PUT() {
  return new Response(null, { status: 405, headers: { Allow: "GET" } });
}
export async function DELETE() {
  return new Response(null, { status: 405, headers: { Allow: "GET" } });
}
export async function PATCH() {
  return new Response(null, { status: 405, headers: { Allow: "GET" } });
}
