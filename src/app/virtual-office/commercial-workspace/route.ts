import { connection } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { readOfficeAgent } from "@/lib/advisor-access/store";
import { commercialWorkspaceAllowed } from "@/lib/commercial-workspace/access";
import { commercialWorkspaceHtml } from "@/lib/commercial-workspace/render";
const headers = { "Cache-Control": "private, no-store, max-age=0", "X-Robots-Tag": "noindex, nofollow, noarchive", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY" };
export async function GET() {
  await connection();
  if (process.env.COMMERCIAL_WORKSPACE_ACTIVATED !== "true") return new Response("Commercial workspace is not activated.", { status: 404, headers });
  const token = await readOfficeAgent((await cookies()).get("p1_vo")?.value);
  if (!commercialWorkspaceAllowed(token)) return new Response("Commercial workspace access requires individual broker approval.", { status: 403, headers });
  const nonce = randomBytes(18).toString("base64");
  return new Response(commercialWorkspaceHtml(nonce, "/images/brand/prime1-realty-logo.png"), { headers: {...headers, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'`} });
}
