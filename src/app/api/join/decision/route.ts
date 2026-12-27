import { integratedBillingEnabled } from "@/lib/recruiting/integrated-billing-config";
import { readPipeline } from "@/lib/recruiting/pipeline-store";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { brokerAuthenticated } from "@/lib/listing-studio/auth";
import { DBPR_LICENSE_SEARCH } from "@/config/dbpr";
import { correctedSigningOpen } from "@/lib/onboarding-docs";
import { z } from "zod";
import { ACTIVE_PACKET_VERSION } from "@/lib/onboarding-docs";
import { agentToken, readBroker } from "@/lib/recruiting/token";
import { logRecord, mailApproved, mailDeclined, mailDecisionLog, mailInfoRequested, send } from "@/lib/recruiting/workflow";

/**
 * Broker decision (from Antony's personal review link). Approval REQUIRES the DBPR result to be recorded
 * as "Current, Active" with the restrictions/discipline review confirmed; an inactive, not-found or
 * unverified license can only be declined or sent back with a request for information.
 */
const Body = z.discriminatedUnion("decision", [
  z.object({
    t: z.string().max(6000),
    decision: z.literal("approve"),
    dbpr: z.literal("Current, Active"),
    disciplineReviewed: z.literal(true),
    newBillingEnrollment: z.boolean().optional().default(false),
    note: z.string().trim().max(2000).optional().default(""),
  }),
  z.object({ t: z.string().max(6000), decision: z.literal("decline"), dbpr: z.string().max(60).optional().default(""), note: z.string().trim().max(2000).optional().default("") }),
  z.object({ t: z.string().max(6000), decision: z.literal("info"), dbpr: z.string().max(60).optional().default(""), note: z.string().trim().min(10).max(2000) }),
]);

export async function POST(req: Request) {
  if (!(await brokerAuthenticated())) return NextResponse.json({ok:false,error:"Broker sign-in required."},{status:403});
  const raw = await req.json().catch(() => null);
  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    const approve = raw?.decision === "approve";
    return NextResponse.json(
      { ok: false, error: approve ? "Approval requires DBPR to show the license as Current, Active and the restrictions/discipline review to be confirmed." : "Please add a message for the applicant (at least a sentence)." },
      { status: 400 },
    );
  }
  const d = parsed.data;
  const b = readBroker(d.t);
  if (!b || b.act) return NextResponse.json({ ok: false, error: "This review link is invalid or expired." }, { status: 403 });
  const a = b.a;
  const origin = new URL(req.url).origin;

  if (d.decision === "approve") {
    if (!correctedSigningOpen()) return NextResponse.json({ok:false,error:"The corrected agreement packet requires broker release approval before new agreements can be issued. The application remains open."},{status:409});
    if (integratedBillingEnabled()) {
      if (!d.newBillingEnrollment) return NextResponse.json({ok:false,error:"Confirm this is a new applicant with no prior payment or subscription before enabling billing."},{status:400});
      const rows = await readPipeline().catch(()=>null);
      if (!rows || rows.some(r=>(r.id===a.id || r.email.toLowerCase()===a.email.toLowerCase() || (!!a.license && r.detail.license===a.license)) && r.history.some(e=>["Paid - license transfer in progress","Affiliated - Virtual Office active"].includes(e.status))))
        return NextResponse.json({ok:false,error:"Existing or uncertain payment history. Broker reconciliation required."},{status:409});
    }
    const approvalId = randomUUID();
    const saved = await logRecord({ id: a.id, status: "Approved - awaiting signature", name: `${a.first} ${a.last}`, email: a.email, detail: { packetVersion: ACTIVE_PACKET_VERSION, approvalId, dbpr: d.dbpr, verificationSource: DBPR_LICENSE_SEARCH, disciplineReviewed: "Yes", billingNew: integratedBillingEnabled() && d.newBillingEnrollment ? "Yes" : "No", decidedAt: new Date().toISOString() } }, true);
    if (!saved) return NextResponse.json({ok:false,error:"Private approval record unavailable. No signing or payment link was issued."},{status:503});
    const url = `${origin}/join/onboarding?t=${encodeURIComponent(agentToken(a, "approved", { packetVersion: ACTIVE_PACKET_VERSION, approvalId }))}`;
    const sent = await send(mailApproved(a, url, d.note), "[join:approved]");
    await Promise.all([
      send(mailDecisionLog(a, "Approved - awaiting signature", [["Decision", "Approved"], ["DBPR (recorded by broker)", d.dbpr], ["Restrictions / discipline reviewed", "Yes"], ["Note to applicant", d.note], ["Approval email delivered", sent ? "Yes" : "NO: follow up"]]), "[join:log]"),
    ]);
    return NextResponse.json({ ok: true, status: "Approved - awaiting signature", emailed: sent });
  }
  if (d.decision === "decline") {
    const saved = await logRecord({ id: a.id, status: "Declined", name: `${a.first} ${a.last}`, email: a.email, detail: { packetVersion: ACTIVE_PACKET_VERSION, dbpr: d.dbpr, decidedAt: new Date().toISOString() } }, correctedSigningOpen());
    if (correctedSigningOpen() && !saved) return NextResponse.json({ok:false,error:"Private decision record unavailable. Decision not issued."},{status:503});
    const sent = await send(mailDeclined(a, d.note), "[join:declined]");
    await Promise.all([
      send(mailDecisionLog(a, "Declined", [["Decision", "Declined"], ["DBPR (recorded by broker)", d.dbpr], ["Note to applicant", d.note], ["Decline email delivered", sent ? "Yes" : "NO: follow up"]]), "[join:log]"),
    ]);
    return NextResponse.json({ ok: true, status: "Declined", emailed: sent });
  }
  const saved = await logRecord({ id: a.id, status: "More information requested", name: `${a.first} ${a.last}`, email: a.email, detail: { infoRequest: d.note, decidedAt: new Date().toISOString() } }, correctedSigningOpen());
  if (correctedSigningOpen() && !saved) return NextResponse.json({ok:false,error:"Private decision record unavailable. Decision not issued."},{status:503});
  const statusUrl = `${origin}/join/status?t=${encodeURIComponent(agentToken(a, "pending"))}`;
  const sent = await send(mailInfoRequested(a, d.note, statusUrl), "[join:info]");
  await Promise.all([
    send(mailDecisionLog(a, "More information requested", [["Request", d.note], ["DBPR (recorded by broker)", d.dbpr], ["Email delivered", sent ? "Yes" : "NO: follow up"]]), "[join:log]"),
  ]);
  return NextResponse.json({ ok: true, status: "More information requested", emailed: sent });
}
