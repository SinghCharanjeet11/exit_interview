import { LEGAL } from "@/lib/legal";

export const dynamic = "force-dynamic";

/** RFC 9116: how to report a vulnerability. Expires is always about six months ahead. */
export function GET(req: Request) {
  const origin = process.env.SITE_URL ?? new URL(req.url).origin;
  const expires = new Date(Date.now() + 182 * 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const body = [
    `Contact: mailto:${LEGAL.email}`,
    `Expires: ${expires}`,
    `Policy: ${origin}/security`,
    `Canonical: ${origin}/.well-known/security.txt`,
    "Preferred-Languages: en",
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
