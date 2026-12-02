import { connection } from "next/server";
import { people, site } from "@/config/site";
import { FROM as RECRUITING_FROM } from "@/lib/recruiting/workflow";

/**
 * Email health check (office use only). POST with header `Authorization: Bearer <EMAIL_CHECK_TOKEN>` sends ONE
 * clearly labelled test email to every address the website routes mail to (lead inbox, Jennifer for
 * management, the broker for careers/recruiting, and every LEAD_EMAIL_CC / RECRUITING_EMAIL_TO address), from
 * both production senders, and returns what Resend answered for each one (accepted + email id, or the error).
 * Disabled (404) unless EMAIL_CHECK_TOKEN is set. No lead is created and no ad conversion is recorded.
 */
export async function POST(req: Request) {
  await connection();
  const token = process.env.EMAIL_CHECK_TOKEN;
  if (!token) return new Response("Not found", { status: 404 });
  if (req.headers.get("authorization") !== `Bearer ${token}`) return new Response("Unauthorized", { status: 401 });
  if (!process.env.RESEND_API_KEY) return Response.json({ ok: false, error: "RESEND_API_KEY is not set" }, { status: 500 });

  const list = (v?: string) => (v ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
  const leadFrom = process.env.LEAD_EMAIL_FROM || "Prime 1 Website <leads@updates.prime1realty.net>";
  const routes: { to: string; from: string; why: string }[] = [];
  const add = (to: string, from: string, why: string) => {
    const t = to.toLowerCase();
    const hit = routes.find((r) => r.to === t && r.from === from);
    if (hit) hit.why += `; ${why}`;
    else routes.push({ to: t, from, why });
  };
  add(process.env.LEAD_EMAIL_TO || site.email, leadFrom, "website leads (to), management leads (cc)");
  add(people.jennifer.email, leadFrom, "property management leads and proposals (to)");
  add(site.recruiting.notify, leadFrom, "agent/careers and commercial leads (to)");
  list(process.env.LEAD_EMAIL_CC).forEach((e) => add(e, leadFrom, "LEAD_EMAIL_CC (cc on every lead)"));
  add(site.recruiting.notify, RECRUITING_FROM(), "agent applications and LCAM employment (to)");
  add(site.recruiting.cc, RECRUITING_FROM(), "agent applications (cc)");
  list(process.env.RECRUITING_EMAIL_TO).forEach((e) => add(e, RECRUITING_FROM(), "RECRUITING_EMAIL_TO"));

  const stamp = new Date().toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" }) + " ET";
  const results = await Promise.all(
    routes.map(async (r) => {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: r.from,
          to: [r.to],
          reply_to: site.email,
          subject: `[Test] Prime 1 website email check (no action needed)`,
          html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111;max-width:560px"><p>This is a one-time test from the prime1realty.net website, sent ${stamp}, to confirm that website emails reach this inbox.</p><p>This address receives: <b>${r.why}</b>.</p><p>No action is needed. If this landed in spam, please mark it "Not spam" so real leads arrive in the inbox.</p></div>`,
          text: `One-time test from the prime1realty.net website (${stamp}) to confirm website emails reach this inbox. This address receives: ${r.why}. No action needed. If this landed in spam, mark it "Not spam".`,
        }),
        signal: AbortSignal.timeout(20_000),
      }).catch((e: unknown) => ({ ok: false, status: 0, json: async () => ({ message: String(e) }) }));
      const j = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      return { to: r.to, from: r.from.replace(/^.*<|>$/g, ""), receives: r.why, accepted: res.ok, status: res.status, id: j.id ?? null, error: res.ok ? null : (j.message ?? "error") };
    }),
  );
  console.log(JSON.stringify({ event: "email-check", results: results.map(({ to, accepted, status }) => ({ to, accepted, status })) }));
  return Response.json({ ok: results.every((r) => r.accepted), results });
}
