import { readRecruitingAgent } from "@/lib/advisor-access/store";
import { NextResponse } from "next/server";
import { correctedSigningOpen } from "@/lib/onboarding-docs";
import { verifiedApproval } from "@/lib/recruiting/approval-gate";
import { z } from "zod";
import { requestContext } from "@/lib/meta-capi";
import { packetLinks, signingOpen, packetVersionFor, ACTIVE_PACKET_VERSION } from "@/lib/onboarding-docs";
import { handbookAcksFor, paymentMode, requestPaymentLink, signHashes, signingDigest } from "@/lib/recruiting/steps";
import { agentToken } from "@/lib/recruiting/token";
import { logRecord, mailSigned, mailSignedBroker, mailSignedOffice, send } from "@/lib/recruiting/workflow";

/**
 * Electronic signature (ESIGN Act / Florida UETA, ch. 668): typed legal name, initials on each handbook
 * acknowledgment, and consent to sign electronically. Requires an APPROVED link; a pending or declined
 * applicant cannot reach or call this step. Records name, time, IP, user agent and a SHA-256 of each document.
 */
const Body = z.object({
  t: z.string().max(6000),
  name: z.string().trim().min(4).max(120),
  initials: z.string().trim().min(2).max(5),
  acks: z.array(z.string().max(500)).min(1).max(10),
  consent: z.literal(true),
  reviewed: z.literal(true),
  packetVersion: z.string().max(80),
  reviewedDigest: z.string().regex(/^[a-f0-9]{64}$/),
});

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z]/g, "");

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Please type your full legal name, your initials on every acknowledgment, and confirm both boxes." }, { status: 400 });
  const d = parsed.data;
  const tok = await readRecruitingAgent(d.t, ["approved"]);
  if (!tok) return NextResponse.json({ ok: false, error: "Signing is available only after broker approval, from your approval email." }, { status: 403 });
  const a = tok.a;
  if (!signingOpen() || (!correctedSigningOpen())) return NextResponse.json({ ok: false, error: "The signing documents are being finalized. The office will email you when signing opens." }, { status: 503 });
  if (!norm(d.name).includes(norm(a.first)) || !norm(d.name).includes(norm(a.last))) {
    return NextResponse.json({ ok: false, error: `Please type your full legal name as it appears on your license (${a.first} ${a.last}).` }, { status: 400 });
  }
  const version = packetVersionFor(tok);
  if (!version || version !== ACTIVE_PACKET_VERSION || d.packetVersion !== version)
    return NextResponse.json({ ok: false, error: "Your agreement version has changed. Please request the current broker-approved packet." }, { status: 409 });
  if (!(await verifiedApproval(tok, "sign"))) return NextResponse.json({ok:false,error:"Current broker approval cannot be verified. Please contact the broker."},{status:409});
  const hashes = await signHashes(version);
  const acks = handbookAcksFor(version);
  if (signingDigest(hashes) !== d.reviewedDigest || d.acks.length !== acks.length || new Set(d.acks).size !== acks.length || !acks.every(x => d.acks.includes(x)))
    return NextResponse.json({ ok: false, error: "Please reopen the current documents and confirm every acknowledgment before signing." }, { status: 409 });
  const ctx = requestContext(req);
  const sig = { at: new Date().toISOString(), name: d.name, ip: ctx.ip, packetVersion: version, docs: hashes };
  const saved = await logRecord({ id: a.id, status: "Signed - awaiting payment", name: `${a.first} ${a.last}`, email: a.email, detail: { packetVersion: version, approvalId: tok.approvalId, signedAt: sig.at, signedName: d.name, initials: d.initials, ip: ctx.ip ?? "", userAgent: req.headers.get("user-agent") ?? "", docs: hashes.map((h) => `${h.title}:${h.sha256}`).join(" | "), reviewedDigest: d.reviewedDigest, acknowledgments: JSON.stringify(d.acks), electronicConsent: "Yes" } }, true);
  if (!saved) return NextResponse.json({ok:false,error:"Signature record unavailable. No payment step was opened."},{status:503});
  const signedToken = agentToken(a, "signed", { sig, packetVersion: version, approvalId: tok.approvalId });
  const origin = new URL(req.url).origin;
  const onboardingUrl = `${origin}/join/onboarding?t=${encodeURIComponent(signedToken)}`;
  const officePay = !["sandbox","stripe"].includes(paymentMode());
  const [agentMailed] = await Promise.all([
    send(mailSigned(a, sig, onboardingUrl, packetLinks(origin, signedToken), hashes, officePay), "[onboarding:signed]"),
    officePay ? requestPaymentLink({ ...tok, st: "signed", sig, packetVersion: version }, origin) : null,
    send(mailSignedBroker(a, sig, hashes), "[onboarding:signed-broker]"),
    send(mailSignedOffice(a), "[onboarding:signed-office]"),
  ]);
  return NextResponse.json({ ok: true, t: signedToken, emailed: agentMailed });
}
