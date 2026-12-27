import { integratedBillingEnabled } from "@/lib/recruiting/integrated-billing-config";
import { NextResponse } from "next/server";
import { brokerAuthenticated } from "@/lib/listing-studio/auth";
import { z } from "zod";
import { completeAffiliation, completePayment } from "@/lib/recruiting/steps";
import { readPipeline, pipelineMode } from "@/lib/recruiting/pipeline-store";
import { verifiedApproval } from "@/lib/recruiting/approval-gate";
import { LEGACY_PACKET_VERSION } from "@/lib/onboarding-docs";
import { readBroker } from "@/lib/recruiting/token";

/**
 * Broker-only actions from links in Antony's record emails:
 *  act "affiliate": DBPR shows the license under Prime 1 -> opens the agent's Virtual Office.
 *  act "paid":      records an onboarding fee received another way (e.g. Stripe outage) -> same as a paid checkout.
 * In tests, "affiliate" is a simulation: it changes nothing at DBPR, it only confirms what the broker saw.
 */
const Body = z.object({ t: z.string().max(8000), confirm: z.literal(true), ref: z.string().trim().max(80).optional().default("") });

export async function POST(req: Request) {
  if (!(await brokerAuthenticated())) return NextResponse.json({ok:false,error:"Broker sign-in required."},{status:403});
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Please tick the confirmation box." }, { status: 400 });
  const b = readBroker(parsed.data.t);
  if (!b?.act || !b.ref) return NextResponse.json({ ok: false, error: "This link is invalid or expired." }, { status: 403 });
  const origin = new URL(req.url).origin;

  if (b.act === "affiliate") {
    if (b.ref.st !== "paid") return NextResponse.json({ ok: false, error: "Affiliation can be confirmed only after signing and payment." }, { status: 409 });
    const result = await completeAffiliation(b.ref, origin);
    if (!result) return NextResponse.json({ok:false,error:"Verified payment or affiliation record requires broker review. No new access link was issued."},{status:409});
    return NextResponse.json({ ok: true, status: "Affiliated - Virtual Office active", emailed: result.agentMailed });
  }
  if (integratedBillingEnabled()) return NextResponse.json({ok:false,error:"Online payment must be reconciled against the provider; do not manually mark it paid."},{status:409});
  if (b.ref.st !== "signed") return NextResponse.json({ ok: false, error: "Payment can be recorded only after approval and signing." }, { status: 409 });
  if (!parsed.data.ref) return NextResponse.json({ok:false,error:"A verified provider receipt reference is required."},{status:400});
  if (pipelineMode() === "disabled") return NextResponse.json({ok:false,error:"Private reconciliation ledger unavailable."},{status:503});
  const record = (await readPipeline().catch(() => [])).find(r => r.id === b.a.id && r.email.toLowerCase() === b.a.email.toLowerCase());
  if (!record || !["Signed - awaiting payment","Payment failed"].includes(record.status)) return NextResponse.json({ok:false,error:"Payment status requires reconciliation; do not charge again."},{status:409});
  if (b.ref.packetVersion && b.ref.packetVersion !== LEGACY_PACKET_VERSION && !(await verifiedApproval(b.ref, "pay"))) return NextResponse.json({ok:false,error:"Current approval and signed record must be verified before recording payment."},{status:409});
  if (!await completePayment(b.ref, origin, parsed.data.ref, "invoice")) return NextResponse.json({ok:false,error:"Payment already recorded or reconciliation required."},{status:409});
  return NextResponse.json({ ok: true, status: "Paid - license transfer in progress" });
}
