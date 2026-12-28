import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const origin = req.headers.get("origin") || "";
  const host = req.headers.get("host") || "";
  let u: URL | null = null;
  try { u = new URL(origin); } catch { /* reject invalid origins */ }
  const live = origin === "https://www.prime1realty.net" || origin === "https://prime1realty.net";
  const local = !process.env.VERCEL && process.env.VERCEL_ENV !== "production" && /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin);
  const preview = process.env.VERCEL_ENV === "preview" && origin === process.env.LISTING_STUDIO_PREVIEW_ORIGIN;
  if (!u || u.origin !== origin || u.host !== host || !(live || local || preview))
    return new Response("Same-origin request required.", { status: 403, headers: { "Cache-Control": "no-store" } });
  const data = await req.formData().catch(() => null);
  const role = data?.get("role");
  if (role !== "broker" && role !== "agent")
    return new Response("Invalid session type.", { status: 400, headers: { "Cache-Control": "no-store" } });
  const res = NextResponse.redirect(new URL("/virtual-office", u), 303);
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  res.cookies.set(role === "broker" ? "p1_listing_broker" : "p1_vo", "", {
    path: "/", httpOnly: true, sameSite: role === "broker" ? "strict" : "lax",
    secure: u.protocol === "https:", maxAge: 0,
  });
  return res;
}
