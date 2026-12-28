import { readRecruitingAgent } from "@/lib/advisor-access/store";
import { NextResponse } from "next/server";
import { z } from "zod";
import { pipelineMode, readPipeline } from "@/lib/recruiting/pipeline-store";
import { verifiedApproval } from "@/lib/recruiting/approval-gate";
import { completePayment, paymentMode } from "@/lib/recruiting/steps";
import { type AgentToken } from "@/lib/recruiting/token";
import { logRecord, mailException, mailPaymentFailed, send } from "@/lib/recruiting/workflow";
import { onboardingPayment } from "@/lib/recruiting/integrated-billing";
import { billingResponse } from "@/lib/recruiting/billing-response";

/**
 * $149 onboarding fee. Only a SIGNED link (which only an approved applicant can obtain) can start payment,
 * so nobody is charged before approval and there are no refunds for declined applicants.
 *   POST {t}                          -> Stripe Checkout URL (or sandbox instructions)
 *   POST {t, simulate:"success"|"fail"} -> sandbox only (never in production unless PAYMENT_SANDBOX=1)
 *   GET  ?session_id&t                -> Stripe success return: verify the session with Stripe, then issue the paid link
 *   GET  ?cancel=1&t                  -> Stripe cancel/failed return: exception to the office, retry link to the agent
 */
const Body = z.object({ t: z.string().max(6000), simulate: z.enum(["success", "fail"]).optional(), poll:z.boolean().optional() });

/** `raw` is the agent's own signed link, reused so they can retry without anything new being issued. */
async function failed(tok: AgentToken, raw: string, origin: string, reason: string, mode: string) {
  const onboardingUrl = `${origin}/join/onboarding?t=${encodeURIComponent(raw)}&payment=failed`;
  await Promise.all([
    send(mailPaymentFailed(tok.a, onboardingUrl, reason), "[onboarding:pay-failed]"),
    send(
      mailException(tok.a, "Payment failed", [
        ["Agent", `${tok.a.first} ${tok.a.last}`],
        ["Email", tok.a.email],
        ["Phone", tok.a.phone],
        ["Mode", mode],
        ["Reason", reason],
        ["What to do", "Follow up administratively so the agent can retry from their onboarding link (sent to them). No charge was made."],
        ["If paid another way", "Ask the broker to reconcile the existing receipt. Do not request a duplicate charge."],
      ]),
      "[onboarding:exception]",
    ),
    logRecord({ id: tok.a.id, status: "Payment failed", name: `${tok.a.first} ${tok.a.last}`, email: tok.a.email, detail: { paymentError: reason } }),
  ]);
  return onboardingUrl;
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  const tok = await readRecruitingAgent(parsed.data.t, ["signed"]);
  if (!tok) return NextResponse.json({ ok: false, error: "Payment opens only after broker approval and your signature." }, { status: 403 });
  const origin = new URL(req.url).origin;
  const mode = paymentMode();
  if (mode === "review") return NextResponse.json({ok:false,error:"The broker must reconcile your existing payment record first. Do not pay again."},{status:409});

  if (mode === "stripe") {
    if(parsed.data.simulate) return NextResponse.json({ok:false,error:"Use the test provider checkout."},{status:403});
    try { return billingResponse(await onboardingPayment(tok,parsed.data.poll),parsed.data.t); }
    catch { return NextResponse.json({ok:false,error:"Billing temporarily unavailable. Do not pay again until reconciled."},{status:503}); }
  }

  if (!(await verifiedApproval(tok, "pay"))) return NextResponse.json({ok:false,error:"Current approval and verified signature required, or payment already recorded."},{status:409});

  if (parsed.data.simulate) {
    if (pipelineMode() === "local") { const row = (await readPipeline()).find(r => r.id === tok.a.id); if (row && ["Paid - license transfer in progress", "Affiliated - Virtual Office active"].includes(row.status)) return NextResponse.json({ok:false,error:"Onboarding payment already recorded."},{status:409}); }
    if (mode !== "sandbox") return NextResponse.json({ ok: false, error: "Sandbox payments are disabled here." }, { status: 403 });
    if (parsed.data.simulate === "fail") {
      const url = await failed(tok, parsed.data.t, origin, "Sandbox: card declined (simulated)", "sandbox");
      return NextResponse.json({ ok: false, failed: true, url: url.replace(origin, ""), error: "Card declined (sandbox test). No charge was made." });
    }
    const result = await completePayment(tok, origin, `SANDBOX-${Date.now().toString(36).toUpperCase()}`, "sandbox");
    if (!result) return NextResponse.json({ok:false,error:"Payment requires broker reconciliation. Do not pay again."},{status:409});
    return NextResponse.json({ ok: true, t: result.paidToken });
  }

  if (mode === "sandbox") return NextResponse.json({ ok: true, sandbox: true });
  return NextResponse.json({ok:false,error:"Payment requires broker reconciliation."},{status:409});
}

// Old return URLs cannot issue payment records. New Checkout uses the private
// billing-return route and server-owned reservation, not a supplied session ID.
export async function GET(req: Request) {
  const u=new URL(req.url);
  return NextResponse.redirect(`${u.origin}/join/onboarding?t=${encodeURIComponent(u.searchParams.get("t")??"")}`,303);
}
