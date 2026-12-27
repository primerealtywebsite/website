import "server-only";
import { integratedBillingEnabled } from "./integrated-billing-config";
import { verifiedApproval } from "./approval-gate";
import { reserveTransition } from "./transition-store";
import { pipelineMode } from "./pipeline-store";
import { PACKET_DOCS, readDocFile, versionedFile, documentHash } from "@/lib/onboarding-docs";
import { agentToken, brokerToken, type AgentToken } from "./token";
import { logRecord, mailDecisionLog, mailAffiliated, mailAffiliatedOffice, mailPaid, mailPaidBroker, mailPaymentRequest, send } from "./workflow";

/** Documents the agent e-signs (the agreement is already executed by the broker). */
export const SIGN_DOCS = PACKET_DOCS.filter((d) => d.sign);

export const HANDBOOK_ACKS = [
  "Independent Contractor Status",
  "Professional Standards & Code of Conduct",
  "Confidentiality, Non-Disclosure & Non-Solicitation",
  "Ownership of Leads, Listings & Intellectual Property",
  "Tools, Systems & Technology Usage",
  "Training, Education & Brand Standards",
  "Financial Responsibilities & Fee Obligations",
];

export const CANDIDATE_ACKS = [
  "Independent contractor status and professional standards",
  "Confidentiality, protected company opportunities, and independent contacts",
  "Tools, systems, market access, records and transaction compliance",
  "Listing-first positioning, brand and advertising standards",
  "Broker review, outside activities and dual-capacity disclosure",
  "Fees: $149 one-time onboarding, $59 monthly, $355 designated TC per covered file per side at closing only; no closing, no TC or cancellation fee. No exit recovery fee. E&O and approved separate technology costs follow written terms.",
] as const;
// A review-only version is never released by this acknowledgement mapping.
// It must separately be registered in onboarding-docs after explicit approval.
export const handbookAcksFor = (version: string) =>
  ["2026.12.27-R2", "2026.12.27-R2.1", "2026.12.27-R3"].includes(version) ? [...CANDIDATE_ACKS] : [...HANDBOOK_ACKS];

export async function signHashes(version: string) {
  return Promise.all(SIGN_DOCS.map(async (d) => ({ title: d.title, sha256: documentHash(await readDocFile(versionedFile(`${d.slug}.pdf`, version))) })));
}
export const signingDigest = (hashes: { title: string; sha256: string }[]) => documentHash(Buffer.from(JSON.stringify(hashes)));

/**
 * Payment mode: Stripe when STRIPE_SECRET_KEY is set; sandbox (simulated, no charge) outside production or when
 * PAYMENT_SANDBOX=1; otherwise "office": the broker sends the agent a payment link himself and records the payment
 * from the one-click link in his email (Antony, 4 Dec 2026: he helps each agent pay).
 */
export function paymentMode(): "stripe" | "sandbox" | "office" | "review" {
  if (integratedBillingEnabled()) return "stripe"; // actual Stripe test-mode hosted checkout, no real charge
  // No real checkout is permitted before a durable reconciled billing record is implemented.
  if (process.env.VERCEL_ENV || process.env.VERCEL || process.env.STRIPE_SECRET_KEY || process.env.PAYMENT_MODE === "office" || process.env.PAYMENT_SANDBOX !== "1" || pipelineMode() !== "local" || !process.env.EMAIL_OUTBOX) return "review";
  return "sandbox";
}

/** Optional fixed payment link (Square, PayPal, Stripe Payment Link...) shown to the agent in "office" mode. */
export function paymentLinkUrl() {
  if (paymentMode() !== "office") return "";
  const u = (process.env.ONBOARDING_PAYMENT_URL ?? "").trim();
  return /^https:\/\/[^\s"'<>]+$/.test(u) ? u : "";
}

/** "Office" mode: email the broker that a signed agent needs a payment link, with a one-click "record payment" link. */
export async function requestPaymentLink(tok: AgentToken, origin: string) {
  const confirmUrl = `${origin}/join/review?t=${encodeURIComponent(brokerToken(tok.a, [], { act: "paid", ref: tok }))}`;
  return Promise.all([
    send(mailPaymentRequest(tok.a, confirmUrl, paymentLinkUrl()), "[onboarding:payment-request]"),
    logRecord({ id: tok.a.id, status: "Signed - awaiting payment", name: `${tok.a.first} ${tok.a.last}`, email: tok.a.email, detail: { paymentRequestedAt: new Date().toISOString() } }),
  ]);
}

/** Shared by Stripe, sandbox and broker-confirmed payments: issue the "paid" link, email the agent and the broker. */
export async function completePayment(tok: AgentToken, origin: string, ref: string, mode: "stripe" | "sandbox" | "invoice") {
  // A new packet must have a durable approval/signature record and exactly one receipt transition.
  if (!await verifiedApproval(tok, "pay")) return null;
  if (!await reserveTransition(tok, "paid")) return null;
  const pay = { at: new Date().toISOString(), ref, mode };
  const saved = await logRecord({ id: tok.a.id, status: "Paid - license transfer in progress", name: `${tok.a.first} ${tok.a.last}`, email: tok.a.email, detail: { payment: `${mode}:${ref}`, paidAt: pay.at, packetVersion: tok.packetVersion, approvalId: tok.approvalId } }, true);
  if (!saved) return null;
  const paidToken = agentToken(tok.a, "paid", { sig: tok.sig, pay, packetVersion: tok.packetVersion, approvalId: tok.approvalId });
  const onboardingUrl = `${origin}/join/onboarding?t=${encodeURIComponent(paidToken)}`;
  const paidRef: AgentToken = { ...tok, st: "paid", pay };
  const affiliateUrl = `${origin}/join/review?t=${encodeURIComponent(brokerToken(tok.a, [], { act: "affiliate", ref: paidRef }))}`;
  await Promise.all([
    send(mailPaid(tok.a, onboardingUrl, ref, mode), "[onboarding:paid]"),
    send(mailPaidBroker(tok.a, ref, mode, affiliateUrl), "[onboarding:paid-broker]"),
    send(mailDecisionLog(tok.a, "Paid - license transfer in progress", []), "[onboarding:paid-office-status]"),
  ]);
  return { paidToken, onboardingUrl };
}

export async function completeAffiliation(ref: AgentToken, origin: string) {
  if (!await verifiedApproval(ref, "affiliate")) return null;
  if (!await reserveTransition(ref, "affiliated")) return null;
  const at = new Date().toISOString();
  const saved = await logRecord({ id: ref.a.id, status: "Affiliated - Virtual Office active", name: `${ref.a.first} ${ref.a.last}`, email: ref.a.email, detail: { affiliatedAt: at, packetVersion: ref.packetVersion, approvalId: ref.approvalId, payment: `${ref.pay!.mode}:${ref.pay!.ref}` } }, true);
  if (!saved) return null;
  const affToken = agentToken(ref.a, "affiliated", { sig: ref.sig, pay: ref.pay, packetVersion: ref.packetVersion, approvalId: ref.approvalId, aff: { at } });
  const voUrl = `${origin}/api/virtual-office?t=${encodeURIComponent(affToken)}`;
  const [agentMailed] = await Promise.all([
    send(mailAffiliated(ref.a, voUrl, integratedBillingEnabled() ? `${origin}/join/onboarding?t=${encodeURIComponent(affToken)}` : undefined), "[onboarding:affiliated]"),
    send(mailAffiliatedOffice(ref.a), "[onboarding:affiliated-office]"),
  ]);
  return { voUrl, agentMailed };
}
