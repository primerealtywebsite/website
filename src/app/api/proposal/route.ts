import { NextResponse } from "next/server";
import { z } from "zod";
import { people, site } from "@/config/site";
import { requestContext, sendCapiEvent } from "@/lib/meta-capi";
import { sendOpenAiCamLead } from "@/lib/openai-capi";
import { esc, officeInbox, send, toText } from "@/lib/recruiting/workflow";
import { sendEmail } from "@/lib/resend";
import { MANAGEMENT_FEE_FIELD } from "@/content/lead-qualification";

/**
 * Request an Association Management Proposal (multipart form, optional RFP attachment up to 3 MB).
 * Routing (Antony's review, 26 Nov 2026): licensed community association management inquiries go to
 * Antony (Designated CAM) and Jennifer M. Rivera (LCAM). The office inbox is copied so Gabrielle Ortiz can
 * provide administrative support (logging, acknowledgment, outstanding information). Every activity that
 * requires a Florida CAM license stays with Antony and Jennifer.
 * The annual operating budget and optional current fee inform a customized proposal; no public pricing gate.
 */
const Fields = z.object({
  associationName: z.string().trim().min(2).max(160),
  location: z.string().trim().min(2).max(160),
  propertyType: z.string().trim().min(2).max(120),
  units: z.string().trim().min(1).max(20),
  budget: z.string().trim().min(2).max(60),
  arrangement: z.string().trim().min(2).max(80),
  services: z.string().trim().min(2).max(1000),
  contactName: z.string().trim().min(2).max(120),
  boardRole: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(10).max(30),

  proposalDeadline: z.string().trim().max(40).optional().default(""),
  renewalDate: z.string().trim().max(40).optional().default(""),
  monthlyManagementFee: z.string().trim().max(120).optional().default(""),
  transitionDate: z.string().trim().max(40).optional().default(""),
  currentManagement: z.string().trim().max(120).optional().default(""),
  onSite: z.string().trim().max(60).optional().default(""),
  message: z.string().trim().max(2000).optional().default(""),
  eventId: z.string().max(80).optional().default(""),
  pageUrl: z.string().max(500).optional().default(""),
  utm: z.string().max(3000).optional().default("{}"),
  // Optional measurement only. Invalid measurement data must not block the proposal.
  chatgptMeasurementConsent: z.string().optional().default(""),
  chatgptClickReference: z.string().optional().default(""),
  company_website: z.string().max(0).optional(),
});

const MAX = 3 * 1024 * 1024;
const OK_TYPES = /\.(pdf|docx?|xlsx?|png|jpe?g)$/i;

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  const raw = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
  const parsed = Fields.safeParse(raw);
  if (!parsed.success) {
    const f = String(parsed.error.issues[0]?.path[0] ?? "form");
    return NextResponse.json({ ok: false, error: `Please check: ${f.replace(/([A-Z])/g, " $1").toLowerCase()}.`, field: f }, { status: 400 });
  }
  const d = parsed.data;
  if (d.company_website) return NextResponse.json({ ok: true });

  const file = form.get("rfp");
  let attachment: { filename: string; content: string } | undefined;
  if (file && typeof file !== "string" && file.size > 0) {
    if (file.size > MAX) return NextResponse.json({ ok: false, error: "The RFP file is larger than 3 MB. Please attach a smaller file or email it after submitting." }, { status: 400 });
    if (!OK_TYPES.test(file.name)) return NextResponse.json({ ok: false, error: "Please attach the RFP as a PDF, Word, Excel or image file." }, { status: 400 });
    attachment = { filename: file.name.replace(/[^\w.\- ]+/g, "_").slice(0, 100), content: Buffer.from(await file.arrayBuffer()).toString("base64") };
  }

  let utm: Record<string, string> = {};
  try {
    utm = JSON.parse(d.utm);
  } catch {}
  const when = new Date().toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" }) + " ET";
  const rows: [string, string][] = [
    ["Association / property", d.associationName],
    ["Property address", d.location],
    ["Property / association type", d.propertyType],
    ["Homes / units / tenant spaces", d.units],
    ["Annual operating budget", d.budget],
    [MANAGEMENT_FEE_FIELD, d.monthlyManagementFee],
    ["Proposal response deadline", d.proposalDeadline],
    ["Current contract renewal date", d.renewalDate],
    ["Contact", d.contactName],
    ["Role", d.boardRole],
    ["Email", d.email],
    ["Phone", d.phone],
    ["Current management arrangement", d.arrangement],
    ["Current management company", d.currentManagement],
    ["Requested services", d.services],
    ["Anticipated transition date", d.transitionDate],
    ["On-site staff needed", d.onSite],
    ["Message", d.message],
    ["RFP attached", attachment ? attachment.filename : "No"],
    ["Page", d.pageUrl],
    ...Object.entries(utm).map(([k, v]): [string, string] => [k, String(v)]),
  ];
  const table = `<table style="border-collapse:collapse">${rows.filter(([, v]) => v).map(([k, v]) => `<tr><td style="padding:5px 14px 5px 0;color:#555;vertical-align:top">${esc(k)}</td><td style="padding:5px 0"><b>${esc(v)}</b></td></tr>`).join("")}</table>`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111;max-width:640px">
<h2 style="margin:0 0 4px">Association management proposal request</h2>
<p style="margin:0 0 12px;color:#555">${when}. Responsible: <b>${esc(people.jennifer.name)}</b> (LCAM), preliminary assessment; final approval by ${esc(people.antony.name)} (Designated CAM). Office copy (admin@): log the inquiry and track outstanding information.</p>
${table}<p style="color:#777;font-size:12px;margin-top:18px">Reply to this email to reach ${esc(d.contactName)}.</p></div>`;

  const office = await sendEmail(
    {
      from: process.env.LEAD_EMAIL_FROM || "Prime 1 Website <leads@updates.prime1realty.net>",
      to: [people.antony.email, people.jennifer.email],
      cc: officeInbox(),
      reply_to: d.email,
      subject: `Management proposal request: ${d.associationName} (${d.units} units, ${d.budget})`,
      html,
      text: toText(html),
      attachments: attachment ? [attachment] : undefined,
    },
    { officeNotice: true, tag: "[proposal]" },
  );

  // Approved acknowledgment to the board contact (text for Antony's approval in the launch report).
  const ack = await send(
    {
      from: process.env.LEAD_EMAIL_FROM_PM || "Prime 1 Property Management <leads@updates.prime1realty.net>",
      to: [d.email],
      reply_to: people.jennifer.email,
      subject: `Prime 1 Property Management: proposal request received for ${d.associationName}`,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#111;max-width:640px"><p>Dear ${esc(d.contactName)},</p>
<p>Thank you for requesting an association management proposal from <b>Prime 1 Property Management</b>, a licensed Florida community association management firm. We received your request for <b>${esc(d.associationName)}</b>${attachment ? " and your RFP" : ""}.</p>
<p>Our management team will review your request, may ask for governing documents, the current budget and open items, and will follow up, usually within one business day.</p>
<p>If anything is outstanding, we will let you know in writing. For a community association emergency, call ${site.phone.display} (live answering 24/7). Office hours are ${esc(site.hours.label)}; closed on federal holidays.</p>
<p>Prime 1 Property Management<br>${esc(site.address.street)}, ${esc(site.address.city)}, ${site.address.region} ${site.address.postal}</p></div>`,
    },
    "[proposal:ack]",
  );

  if (process.env.GOOGLE_SHEETS_WEBHOOK_URL) {
    await fetch(process.env.GOOGLE_SHEETS_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ kind: "association_proposal", secret: process.env.LEAD_WEBHOOK_SECRET ?? "", sendEmails: false, leadType: "management", label: "Association management proposal", submittedAt: new Date().toISOString(), name: d.contactName, email: d.email, phone: d.phone, answers: Object.fromEntries(rows) }),
      redirect: "follow",
      signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
  }

  const ctx = requestContext(req);
  await sendCapiEvent({
    event: "Lead",
    eventId: d.eventId || `prop-${Date.now()}`,
    url: d.pageUrl || `${site.url}/property_management`,
    user: { ...ctx, email: d.email, phone: d.phone },
    customData: { lead_type: "management", content_category: "association_proposal", units: d.units },
  }).catch(() => null);

  if (!office) {
    const existingLead = { ...d, chatgptClickReference: undefined, chatgptMeasurementConsent: undefined };
    console.error("[proposal] OFFICE EMAIL FAILED", JSON.stringify({ ...existingLead, attachment: attachment?.filename }));
    return NextResponse.json({ ok: false, error: `Sorry, we couldn't send that. Please call ${site.phone.display}.` }, { status: 502 });
  }
  // Report only after the office notification succeeds. Failures in ad measurement
  // remain independent of the existing email, acknowledgment, sheet and form flow.
  await sendOpenAiCamLead({
    pageUrl: d.pageUrl,
    clickReference: d.chatgptClickReference,
    consent: d.chatgptMeasurementConsent === "yes",
    officeReceived: true,
    eventId: d.eventId,
    timestampMs: Date.now(),
  }).catch(() => null);
  return NextResponse.json({ ok: true, acknowledged: ack });
}
