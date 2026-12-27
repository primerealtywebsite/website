import "server-only";
import { site } from "@/config/site";
import { DBPR_LICENSE_SEARCH, DBPR_HOME } from "@/config/dbpr";
import { OFFER, STANDARDS, usd } from "@/config/offer";
import { sendEmail } from "@/lib/resend";
import type { AgentToken, Applicant, Stage } from "./token";
import { appendPipelineEvent, pipelineMode } from "./pipeline-store";

/**
 * Prime 1 agent affiliation workflow (recreates the former Capped process on prime1realty.net).
 *
 *  1. Review & submit      prospect reviews the offer, FAQ, agreement review copy and steps on /join, then applies
 *  2. Pending broker review every submission stays pending; Antony gets ONE complete record with flags
 *  3. Decision              Antony approves, declines or requests information from his review link
 *  4. Sign                  approved agents e-sign the broker-executed agreement and handbook acknowledgment
 *  5. Pay                   $149 onboarding fee (Stripe; sandbox outside production)
 *  6. License transfer      written transfer + MLS / listings / pendings / technology instructions
 *  7. Affiliated            Antony confirms the license shows Prime 1; the Virtual Office opens; Antony onboards
 *
 * Who is responsible at each status (shown on every record email and in the Applicants sheet):
 * decisions are Antony's; administrative follow-up (incomplete files, payment exceptions, records)
 * is the Prime 1 operations inbox (admin). Recruiting calls, objections, compensation interpretation and
 * affiliation decisions are never assigned to operations support.
 */

export const BROKER = { name: site.recruiting.name, email: site.recruiting.notify };
export const OFFICE_NAME = "Prime 1 Operations (Gabrielle Ortiz, admin)";

export function officeInbox() {
  return [...new Set([site.recruiting.cc, ...(process.env.RECRUITING_EMAIL_CC || process.env.LEAD_EMAIL_CC || "").split(",").map((x) => x.trim())].filter(Boolean))].filter((e) => e !== BROKER.email);
}

export const FROM = () => process.env.RECRUITING_EMAIL_FROM || "Prime 1 Realty <recruiting@updates.prime1realty.net>";
/** Applicant replies go to the admin inbox (records), never an invitation to email the broker about joining. */
export const REPLY_TO = site.email;

export type Status =
  | "Incomplete"
  | "Pending broker review"
  | "More information requested"
  | "Approved - awaiting signature"
  | "Declined"
  | "Signed - awaiting payment"
  | "Payment failed"
  | "Paid - license transfer in progress"
  | "Affiliated - Virtual Office active";

export const NEXT: Record<Status, { action: string; owner: string }> = {
  Incomplete: { action: "Applicant to finish the application; flag the incomplete file after 24 hours", owner: OFFICE_NAME },
  "Pending broker review": { action: "Verify license on DBPR and decide: approve, decline or request information", owner: BROKER.name },
  "More information requested": { action: "Applicant to respond in writing", owner: "Applicant" },
  "Approved - awaiting signature": { action: "Applicant to e-sign the agreement and handbook acknowledgment", owner: "Applicant" },
  Declined: { action: "None (file closed)", owner: "-" },
  "Signed - awaiting payment": { action: `Collect the ${usd(OFFER.fees.onboarding)} onboarding fee (the broker sends the payment link while online card payment is off), then record it; onboarding paperwork support begins`, owner: `${BROKER.name} / ${OFFICE_NAME}` },
  "Payment failed": { action: "Follow up so the applicant can retry payment", owner: OFFICE_NAME },
  "Paid - license transfer in progress": { action: "Process the DBPR license transfer, then confirm affiliation from the record email", owner: BROKER.name },
  "Affiliated - Virtual Office active": { action: "Administrative onboarding; ADP, email and tools setup", owner: `${BROKER.name} / ${OFFICE_NAME}` },
};

export type Application = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  licenseStatus: string;
  licenseType: string;
  licenseNumber: string;
  currentBrokerage: string;
  yearsLicensed: string;
  focus: string;
  closings: string;
  volume: string;
  commercialExperience: string;
  commercialDeals: string;
  listingExperience?: string;
  pipelineSummary?: string;
  activeListings: string;
  pendingTransactions: string;
  affiliationDate: string;
  markets: string;
  association: string;
  mls: string[];
  discipline: string;
  disciplineDetail: string;
  heardFrom: string;
  referredBy: string;
  speakRequest: string;
  message: string;
  reviewedMaterials: boolean;
};

export const trackOf = (focus: string): Applicant["track"] => (/both|\+/i.test(focus) ? "both" : /commercial/i.test(focus) ? "commercial" : "residential");

const LICENSE_RE = /^(SL|BK|BL)\d{6,7}$/;

/** Flags for the broker. Nothing is auto-declined: every submission stays pending until Antony decides. */
export function evaluate(a: Application) {
  const flags: string[] = [];
  const track = trackOf(a.focus);
  if (!LICENSE_RE.test(a.licenseNumber)) flags.push(`License number "${a.licenseNumber}" is not a valid Florida format (SL/BK/BL + 6-7 digits): cannot be verified as entered`);
  if (!/^active/i.test(a.licenseStatus)) flags.push("Applicant reports an INACTIVE license: cannot affiliate until the license is active");
  const typeLetter = a.licenseType.match(/\((SL|BL|BK)\)/)?.[1];
  if (typeLetter && LICENSE_RE.test(a.licenseNumber)) {
    const prefix = a.licenseNumber.slice(0, 2);
    const ok = typeLetter === prefix || (typeLetter === "BL" && prefix === "BK");
    if (!ok) flags.push(`Discrepancy: license type ${typeLetter} does not match number prefix ${prefix}`);
  }
  if (!a.listingExperience || a.listingExperience.trim().length < 15) flags.push("Listing production evidence requires clarification");
  if (!a.pipelineSummary || a.pipelineSummary.trim().length < 15) flags.push("Independent business development and pipeline evidence requires clarification");
  if (track !== "commercial" && (!a.closings || a.closings === "0")) flags.push("Recent residential production requires clarification; review the full track record");
  if (track !== "residential" && !/sales and leasing/i.test(a.commercialExperience)) {
    flags.push(`Commercial: reports "${a.commercialExperience || "no"}" experience (standard: ${STANDARDS.commercialLabel})`);
  }
  if (/^yes/i.test(a.discipline)) flags.push("Applicant disclosed a complaint, restriction or discipline: review the DBPR record and decide whether a written explanation is needed");
  if (!a.currentBrokerage) flags.push("Current brokerage not provided");
  return { flags, track, summary: flags.length ? `Flagged for review (${flags.length})` : "No automatic flags; license and production require broker verification" };
}

export const dbprLink = () => DBPR_LICENSE_SEARCH;

// ---------- record log (Google Sheet "Applicants" tab, one row per applicant ID) ----------

export async function logRecord(r: { id: string; status: Status; name?: string; email?: string; detail?: Record<string, unknown> }, requirePrivate = false) {
  let privateLogged = false;
  if (pipelineMode() !== "disabled") {
    try { privateLogged = await appendPipelineEvent(r); }
    catch { console.error("[recruiting] private pipeline event could not be saved"); }
  }
  if (requirePrivate && !privateLogged) return false;
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (!url) return privateLogged;
  const next = NEXT[r.status];
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ kind: "applicant_status", secret: process.env.LEAD_WEBHOOK_SECRET ?? "", sendEmails: false, at: new Date().toISOString(), id: r.id, status: r.status, nextAction: next.action, owner: next.owner, name: r.name, email: r.email, ...Object.fromEntries(Object.entries(r.detail ?? {}).filter(([k]) => ["phone", "license", "licenseStatus", "track", "markets", "association", "affiliationDate"].includes(k))) }),
      redirect: "follow",
      signal: AbortSignal.timeout(20_000),
    });
    const j = await res.json().catch(() => null);
    return privateLogged || Boolean(res.ok && j?.ok);
  } catch (e) {
    console.error("[recruiting] sheet log failed", e);
    return privateLogged;
  }
}

// ---------- email building blocks ----------

export const esc = (s: string) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const btn = (href: string, label: string, tone = "#d90a0a") =>
  `<a href="${esc(href)}" style="display:inline-block;background:${tone};color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;margin:4px 8px 4px 0">${esc(label)}</a>`;
const list = (items: string[], ordered = false) =>
  `<${ordered ? "ol" : "ul"} style="padding-left:20px;margin:0 0 12px">${items.map((t) => `<li style="margin:0 0 6px">${t}</li>`).join("")}</${ordered ? "ol" : "ul"}>`;
const table = (rows: [string, string][]) =>
  `<table style="border-collapse:collapse;margin:8px 0 14px">${rows
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="padding:5px 14px 5px 0;color:#555;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:5px 0"><b>${esc(v)}</b></td></tr>`)
    .join("")}</table>`;
const statusBar = (id: string, status: Status) => {
  const n = NEXT[status];
  return `<p style="margin:0 0 16px;padding:10px 12px;background:#f4f4f2;border-radius:8px;font-size:13px"><b>Record ${esc(id)}</b> · Status: <b>${esc(status)}</b><br>Next action: ${esc(n.action)} · Responsible: <b>${esc(n.owner)}</b></p>`;
};
const signoff = `<p style="margin-top:24px">Prime 1 Realty<br>${esc(site.address.street)}, ${esc(site.address.city)}, ${site.address.region} ${site.address.postal}<br>${site.phone.display} · Office hours ${esc(site.hours.label)}</p>`;
const wrap = (inner: string) => `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#111;max-width:640px">${inner}</div>`;
export const toText = (html: string) =>
  html
    .replace(/<br\s*\/?>/g, "\n")
    .replace(/<\/(p|h\d|li|tr|div)>/g, "\n")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g, "$2: $1")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();

type Mail = { from?: string; to: string[]; cc?: string[]; reply_to?: string; subject: string; html: string; office?: boolean; privateDelivery?: boolean };
export async function send(m: Mail, tag: string) {
  return sendEmail({ from: m.from ?? FROM(), to: m.to, cc: m.cc?.length ? m.cc : undefined, reply_to: m.reply_to, subject: m.subject, html: m.html, text: toText(m.html) }, { officeNotice: m.office, privateDelivery: m.privateDelivery, tag });
}

const AFFILIATION_STEPS = [
  "Pending broker review: the broker verifies your license on DBPR and reviews your file.",
  "Decision: approval, a request for more information, or a decline, in writing.",
  "After approval: e-sign the Independent Contractor Agreement and Handbook acknowledgment.",
  `Pay the ${usd(OFFER.fees.onboarding)} onboarding fee (only after approval and signing).`,
  "License transfer to Prime 1, with written MLS, listing, pending-transaction and technology instructions.",
  "Virtual Office access and administrative onboarding.",
];

// ---------- applicant emails ----------

/** Same email for qualifying and flagged applicants: every file is pending until the broker decides. */
export function mailReceived(a: Applicant, opts: { statusUrl: string; reviewDocs: { title: string; url: string }[]; speakRequest: string; updated: boolean; origin: string }) {
  return {
    to: [a.email],
    privateDelivery: true,
    reply_to: REPLY_TO,
    subject: opts.updated ? `Prime 1 Realty: your application was updated (${a.id})` : `Prime 1 Realty: application received (${a.id})`,
    html: wrap(`<p>Hi ${esc(a.first)},</p>
<p>Thank you for applying to affiliate with <b>Prime 1 Realty</b>. ${opts.updated ? "We updated your existing application with the details you just submitted. No duplicate record was created." : "Your application has been received."}</p>
<p><b>Status: Pending broker review.</b> Every application stays pending until our Broker of Record makes a decision. You will hear from us in writing when a decision is made or if more information is needed.</p>
<h3 style="margin:22px 0 8px">How affiliation works</h3>${list(AFFILIATION_STEPS.map(esc), true)}
${opts.speakRequest ? `<p style="padding:10px 12px;background:#f4f4f2;border-radius:8px">Your written request to speak with the broker was attached to your application: <i>"${esc(opts.speakRequest)}"</i>. The broker may reply in writing, offer a call or meeting, or make a decision from your file.</p>` : ""}
<p>You can check your status, respond to a request for information, or submit a written request to speak with the broker here:</p>
<p>${btn(opts.statusUrl, "View my application status", "#111")}</p>
<h3 style="margin:22px 0 8px">Materials you reviewed</h3>
${list(opts.reviewDocs.map((d) => `<a href="${esc(opts.origin + d.url)}">${esc(d.title)}</a>`))}
<p style="font-size:13px;color:#555">These are review copies. The agreement for signature and the onboarding packet are issued only after approval. No payment is collected before approval.</p>
${signoff}`),
  };
}

export function mailInfoRequested(a: Applicant, note: string, statusUrl: string) {
  return {
    to: [a.email],
    privateDelivery: true,
    reply_to: REPLY_TO,
    subject: `Prime 1 Realty: more information needed for your application (${a.id})`,
    html: wrap(`<p>Hi ${esc(a.first)},</p><p>Our Broker of Record reviewed your application and needs more information before making a decision:</p>
<blockquote style="margin:0 0 14px;padding:10px 14px;border-left:4px solid #d90a0a;background:#faf7f5">${esc(note).replace(/\n/g, "<br>")}</blockquote>
<p>Please respond in writing from your application page. Your response is attached to your file.</p><p>${btn(statusUrl, "Respond to this request", "#111")}</p>
<p style="font-size:13px;color:#555">Status: Pending broker review.</p>${signoff}`),
  };
}

export function mailApproved(a: Applicant, onboardingUrl: string, note: string) {
  return {
    to: [a.email],
    privateDelivery: true,
    reply_to: REPLY_TO,
    subject: `Prime 1 Realty: application approved, next steps (${a.id})`,
    html: wrap(`<p>Hi ${esc(a.first)},</p><p>Your application to affiliate with <b>Prime 1 Realty</b> has been <b>approved</b> by ${esc(BROKER.name)}, Broker of Record.</p>
${note ? `<blockquote style="margin:0 0 14px;padding:10px 14px;border-left:4px solid #0a7a3d;background:#f3faf5">${esc(note).replace(/\n/g, "<br>")}</blockquote>` : ""}
<p>Your onboarding page guides you through each step in order:</p>${list(
      [
        "Review and e-sign the Independent Contractor Agreement and the Handbook acknowledgment.",
        `Pay the ${usd(OFFER.fees.onboarding)} one-time onboarding fee.`,
        "Start your license transfer to Prime 1 and follow the written MLS, listing, pending-transaction and technology instructions.",
        "Once the license shows Prime 1, your Virtual Office opens and our administrative team completes your onboarding.",
      ].map(esc),
      true,
    )}<p>${btn(onboardingUrl, "Start onboarding")}</p>
<p style="font-size:13px;color:#555">This link is personal to you. Please do not change brokerages or move listings until your transfer instructions say so.</p>${signoff}`),
  };
}

export function mailDeclined(a: Applicant, note: string) {
  return {
    to: [a.email],
    privateDelivery: true,
    reply_to: REPLY_TO,
    subject: `Prime 1 Realty: your application (${a.id})`,
    html: wrap(`<p>Hi ${esc(a.first)},</p><p>Thank you for your interest in affiliating with Prime 1 Realty and for the time you took to review our materials and apply.</p>
<p>After review, we are not able to offer affiliation at this time.${note ? "" : " This decision is final for this application."}</p>
${note ? `<blockquote style="margin:0 0 14px;padding:10px 14px;border-left:4px solid #999;background:#f6f6f6">${esc(note).replace(/\n/g, "<br>")}</blockquote>` : ""}
<p>No agreement was issued and no payment was collected. We wish you continued success.</p>${signoff}`),
  };
}

export function mailSigned(a: Applicant, sig: NonNullable<AgentToken["sig"]>, onboardingUrl: string, docs: { title: string; url: string }[], hashes: { title: string; sha256: string }[], officePay = false) {
  return {
    to: [a.email],
    privateDelivery: true,
    reply_to: REPLY_TO,
    subject: `Prime 1 Realty: signed documents and your next step (${a.id})`,
    html: wrap(`<p>Hi ${esc(a.first)},</p><p>Thank you. Your electronic signature was recorded:</p>
${table([
      ["Signed by", sig.name],
      ["Email", a.email],
      ["Signed at", new Date(sig.at).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "long", timeStyle: "short" }) + " ET"],
      ["IP address", sig.ip ?? ""],
      ["Record", a.id],
    ])}
<p style="font-size:13px;color:#555">Documents signed (SHA-256 of each file as presented):</p>${list(hashes.map((h) => `${esc(h.title)}<br><span style="font-family:monospace;font-size:11px;color:#555">${h.sha256}</span>`))}
<p><b>Next step:</b> ${
      officePay
        ? `${esc(BROKER.name)} will review existing receipts and advise you if the ${usd(OFFER.fees.onboarding)} onboarding fee is verified unpaid. Do not pay again if already paid.`
        : `pay the ${usd(OFFER.fees.onboarding)} onboarding fee from your onboarding page.`
    }</p><p>${btn(onboardingUrl, "Continue onboarding")}</p>
<h3 style="margin:22px 0 8px">Your documents</h3>${list(docs.map((d) => `<a href="${esc(d.url)}">${esc(d.title)}</a>`))}${signoff}`),
  };
}

export function mailPaid(a: Applicant, onboardingUrl: string, ref: string, mode: string) {
  return {
    to: [a.email],
    privateDelivery: true,
    reply_to: REPLY_TO,
    subject: `Prime 1 Realty: onboarding fee received, start your license transfer (${a.id})`,
    html: wrap(`<p>Hi ${esc(a.first)},</p><p>We received your ${usd(OFFER.fees.onboarding)} onboarding fee${mode === "sandbox" ? " <b>(SANDBOX TEST, no real charge)</b>" : ""}. Reference: <b>${esc(ref)}</b>.</p>
<p><b>Next step: your license transfer.</b> Your onboarding page has the written instructions for the transfer, your MLS and association access, active listings, pending transactions and technology setup.</p>
<p>${btn(onboardingUrl, "Open transfer instructions")}</p>
<p>When your license shows Prime 1 Realty, your Virtual Office opens and our administrative team completes your onboarding.</p>${signoff}`),
  };
}

export function mailPaymentFailed(a: Applicant, onboardingUrl: string, reason: string) {
  return {
    to: [a.email],
    privateDelivery: true,
    reply_to: REPLY_TO,
    subject: `Prime 1 Realty: onboarding payment not completed (${a.id})`,
    html: wrap(`<p>Hi ${esc(a.first)},</p><p>Your ${usd(OFFER.fees.onboarding)} onboarding payment was not completed${reason ? ` (${esc(reason)})` : ""}. No charge was made. You can try again from your onboarding page; your signed documents and approval are kept.</p>
<p>${btn(onboardingUrl, "Retry payment")}</p>${signoff}`),
  };
}

export function mailAffiliated(a: Applicant, voUrl: string, monthlyUrl?:string) {
  return {
    to: [a.email],
    privateDelivery: true,
    reply_to: BROKER.email,
    subject: `Welcome to Prime 1 Realty: your Virtual Office is active`,
    html: wrap(`<p>Hi ${esc(a.first)},</p><p>Your license is now affiliated with <b>Prime 1 Realty</b>. Welcome.</p>
<p>Your <b>Virtual Office</b> is the one place for your signature record, agreement packet, onboarding checklist, approved resources and instructions for the brokerage tools (MoxiWorks, SkySlope, company email and ADP payment setup${a.track !== "residential" ? ", brokerage managed commercial marketing; individual Buildout access requires separate approval" : ""}).</p>
<p>${btn(voUrl, "Open my Virtual Office")}</p>
${monthlyUrl ? `<p>Review and authorize the $59 monthly platform fee separately. ${btn(monthlyUrl,"Review monthly payment")}</p>` : ""}
<p>Our administrative team will contact you to complete onboarding. Brokerage matters are handled under the oversight of ${esc(BROKER.name)}, Broker of Record; the office is reachable at ${esc(site.email)} or ${site.phone.display}.</p>
<p style="font-size:13px;color:#555">Bookmark the Virtual Office. On a new device, use Agent Login on prime1realty.net.</p>${signoff}`),
  };
}

// ---------- office emails ----------

export function mailRecord(opts: { a: Applicant; app: Application; flags: string[]; summary: string; reviewUrl: string; updated: boolean; submittedLocal: string; source: [string, string][]; applicantEmailed: boolean }) {
  const { a, app } = opts;
  const rows: [string, string][] = [
    ["Name", `${a.first} ${a.last}`],
    ["Email", a.email],
    ["Phone", a.phone],
    ["License status (self-reported)", app.licenseStatus],
    ["License type", app.licenseType],
    ["License number", app.licenseNumber],
    ["Current brokerage", app.currentBrokerage],
    ["Years licensed", app.yearsLicensed],
    ["Focus", app.focus],
    ["Residential closings, last 12 months", app.closings],
    ["Residential volume, last 12 months", app.volume],
    ["Commercial experience", app.commercialExperience],
    ["Commercial transactions, last 24 months", app.commercialDeals],
    ["Listing production (self-reported)", app.listingExperience || ""],
    ["Independent business development and pipeline (self-reported)", app.pipelineSummary || ""],
    ["Active listings to transition", app.activeListings],
    ["Pending transactions to transition", app.pendingTransactions],
    ["Anticipated affiliation date", app.affiliationDate],
    ["Markets served", app.markets],
    ["REALTOR® association", app.association],
    ["MLS needs", app.mls.join(", ")],
    ["Complaints / restrictions / discipline", app.discipline + (app.disciplineDetail ? `: ${app.disciplineDetail}` : "")],
    ["Reviewed offer, FAQ, agreement and steps", app.reviewedMaterials ? "Yes (confirmed)" : "No"],
    ["Heard about Prime 1", app.heardFrom],
    ["Introduced / referred by", app.referredBy],
    ["Message", app.message],
    ...opts.source,
  ];
  return {
    to: [BROKER.email],
    privateDelivery: true,
    reply_to: a.email,
    office: true,
    subject: `${opts.updated ? "UPDATED " : ""}Agent application ${a.id}: ${a.first} ${a.last} (${app.licenseNumber}) · ${opts.flags.length ? "FLAGGED" : "no automatic flags"} · PENDING`,
    html: wrap(`<h2 style="margin:0 0 6px">${opts.updated ? "Updated agent application (same record)" : "New agent application"}: pending your decision</h2>
${statusBar(a.id, "Pending broker review")}
<p style="margin:0 0 6px"><b>${esc(opts.summary)}</b></p>
${opts.flags.length ? list(opts.flags.map((f) => `<span style="color:#b30808">${esc(f)}</span>`)) : ""}
${app.speakRequest ? `<div style="margin:12px 0;padding:10px 14px;border-left:4px solid #d90a0a;background:#faf7f5"><b>Written request to speak with you (attached to the application):</b><br>${esc(app.speakRequest).replace(/\n/g, "<br>")}<br><span style="font-size:12px;color:#555">No appointment was offered or scheduled. You may reply in writing, offer a call or meeting, or decide from the file.</span></div>` : ""}
<h3 style="margin:18px 0 6px">Verify before deciding</h3>
${list([
      `License status, restrictions and discipline: <a href="${dbprLink()}">DBPR license search</a>. Choose Search by License Number, select Submit, enter ${esc(app.licenseNumber)} and select Real Estate if needed. If the link fails, open the <a href="${DBPR_HOME}">official DBPR homepage</a> and choose Verify a License. Record the result below only after checking the applicant's matching license, current active status and disciplinary history. If the state portal is unavailable, leave the application pending.`,
      "Production: verify reported listing and sales history, volume, role and independent business development using MLS or other appropriate records. Assess each applicant individually; no fixed transaction count establishes qualification.",
      "If a complaint appears, decide whether you need a written explanation (use Request more information).",
    ])}
<p>${btn(opts.reviewUrl, "Review & decide")}</p>
<h3 style="margin:18px 0 6px">Complete record</h3>${table(rows)}
<p style="color:#555;font-size:13px">The applicant ${opts.applicantEmailed ? "was emailed the standard pending-review confirmation (no booking link, no agreement, no signed documents, no payment request)" : "confirmation email did NOT go out; Northern Lights please follow up"}.<br>Submitted ${esc(opts.submittedLocal)}. Reply to this email to write to the applicant. The review link is personal to you; do not forward it.</p>`),
  };
}

export function mailApplicantMessage(a: Applicant, kind: "speak" | "info", text: string, reviewUrl: string) {
  return {
    to: [BROKER.email],
    privateDelivery: true,
    reply_to: a.email,
    office: true,
    subject: `${kind === "speak" ? "Request to speak" : "Information provided"}: ${a.first} ${a.last} (${a.id})`,
    html: wrap(`<h2 style="margin:0 0 6px">${kind === "speak" ? "Written request to speak or meet" : "Applicant response to your information request"}</h2>${statusBar(a.id, "Pending broker review")}
<div style="margin:12px 0;padding:10px 14px;border-left:4px solid #d90a0a;background:#faf7f5">${esc(text).replace(/\n/g, "<br>")}</div>
<p style="font-size:13px;color:#555">Attached to application ${esc(a.id)}. ${kind === "speak" ? "Nothing was scheduled. You decide whether to reply in writing, offer a call or meeting, or decide from the file." : ""}</p>
<p>${btn(reviewUrl, "Review & decide")}</p>`),
  };
}

export function mailDecisionLog(a: Applicant, status: Status, _detail: [string, string][]) {
  return {
    to: officeInbox().length ? officeInbox() : [BROKER.email],
    cc: officeInbox().length ? [BROKER.email] : undefined,
    office: true,
    subject: `Applicant ${a.id} ${a.first} ${a.last}: ${status}`,
    html: wrap(`<h2 style="margin:0 0 6px">Applicant record update</h2>${statusBar(a.id, status)}${table([["Advisor", `${a.first} ${a.last}`], ["Email", a.email], ["Record", a.id]])}`),
  };
}

export function mailSignedOffice(a: Applicant) {
  return mailDecisionLog(a, "Signed - awaiting payment", []);
}
export function mailSignedBroker(a: Applicant, sig: NonNullable<AgentToken["sig"]>, hashes: { title: string; sha256: string }[]) {
  return {
    to: [BROKER.email], privateDelivery: true,
    subject: `Private signature evidence: ${a.first} ${a.last} (${a.id})`,
    html: wrap(statusBar(a.id, "Signed - awaiting payment") + table([["Signed as", sig.name], ["Signed at", sig.at], ["IP", sig.ip ?? ""], ["Packet", sig.packetVersion ?? "Legacy"]]) + list(hashes.map(h => `${esc(h.title)}: ${esc(h.sha256)}`))),
  };
}

export function mailPaymentRequest(a: Applicant, confirmUrl: string, payUrl: string) {
  const fee = usd(OFFER.fees.onboarding);
  return {
    to: [BROKER.email],
    privateDelivery: true,
    office: true,
    reply_to: a.email,
    subject: `Send payment link: ${a.first} ${a.last} (${a.id}) signed, ${fee} onboarding fee due`,
    html: wrap(`<h2 style="margin:0 0 6px">Signed agent needs a payment link</h2>${statusBar(a.id, "Signed - awaiting payment")}
<p>${esc(a.first)} ${esc(a.last)} signed the agreement and handbook acknowledgment. Verify historical receipts and provider status before requesting any payment; do not send a second payment link for an already paid onboarding fee.</p>
${table([
      ["Agent", `${a.first} ${a.last}`],
      ["Email", a.email],
      ["Phone", a.phone],
      ["License", `${a.licenseType} ${a.license}`],
      ["Amount", `${fee} (one time)`],
    ])}
<p><b>1.</b> Only if the fee is verified unpaid, send ${esc(a.first)} a payment link for ${fee}${payUrl ? ` (the standing link the agent also sees on their onboarding page: <a href="${esc(payUrl)}">${esc(payUrl)}</a>)` : ""}. Replying to this email goes to the agent.</p>
<p><b>2.</b> When the money arrives, record it. That emails ${esc(a.first)} the license transfer instructions and starts the next step:</p>
<p>${btn(confirmUrl, "Record payment received")}</p>`),
  };
}

export function mailPaidBroker(a: Applicant, ref: string, mode: string, affiliateUrl: string) {
  return {
    to: [BROKER.email],
    privateDelivery: true,
    office: true,
    subject: `Paid: ${a.first} ${a.last} (${a.id}): license transfer can begin`,
    html: wrap(`<h2 style="margin:0 0 6px">Onboarding fee paid: license transfer can begin</h2>${statusBar(a.id, "Paid - license transfer in progress")}
${table([
      ["Agent", `${a.first} ${a.last}`],
      ["License", `${a.licenseType} ${a.license}`],
      ["Payment", `${usd(OFFER.fees.onboarding)} · ${mode === "sandbox" ? "SANDBOX TEST (no charge)" : mode} · ${ref}`],
    ])}
<p>The agent has the written transfer, MLS, listing, pending-transaction and technology instructions. When DBPR shows the license under Prime 1 Realty, confirm it here to open the agent's Virtual Office:</p>
<p>${btn(affiliateUrl, "Confirm license affiliated")}</p>
<p style="font-size:13px;color:#555">This confirmation link is personal to you; do not forward it.</p>`),
  };
}

export function mailException(a: Applicant, what: string, detail: [string, string][]) {
  return {
    to: officeInbox().length ? officeInbox() : [BROKER.email],
    cc: officeInbox().length ? [BROKER.email] : undefined,
    office: true,
    subject: `ACTION NEEDED (${OFFICE_NAME.split(" (")[0]}): ${what}: ${a.first} ${a.last} (${a.id})`,
    html: wrap(`<h2 style="margin:0 0 6px">Exception: ${esc(what)}</h2>${statusBar(a.id, what === "Payment failed" ? "Payment failed" : "Incomplete")}${table(detail)}`),
  };
}

export function mailAffiliatedOffice(a: Applicant) {
  return {
    to: officeInbox().length ? officeInbox() : [BROKER.email],
    cc: officeInbox().length ? [BROKER.email] : undefined,
    office: true,
    subject: `Affiliated: ${a.first} ${a.last} (${a.id}): Virtual Office active`,
    html: wrap(`<h2 style="margin:0 0 6px">Agent affiliated</h2>${statusBar(a.id, "Affiliated - Virtual Office active")}
<p>Set up: company email, Virtual Office, MoxiWorks, SkySlope / DigiSign, ADP payment setup${a.track !== "residential" ? ", broker managed Buildout marketing and any separately authorized named user access" : ""}, MLS / association per the agent's market. Administrative onboarding by the office.</p>
<p>Access is delivered privately to the advisor. For a lost link, ask the broker to verify identity and reissue it directly to the advisor.</p>`),
  };
}

export type { Stage };
