import "server-only";
import { createHash } from "node:crypto";
import { PACKET_DOCS, readDocFile } from "@/lib/onboarding-docs";
import { agentToken, brokerToken, type AgentToken } from "./token";
import { logRecord, mailAffiliated, mailAffiliatedOffice, mailPaid, mailPaidBroker, mailPaymentRequest, send } from "./workflow";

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

export async function signHashes() {
  return Promise.all(SIGN_DOCS.map(async (d) => ({ title: d.title, sha256: createHash("sha256").update(await readDocFile(`${d.slug}.pdf`)).digest("hex") })));
}

/**
 * Payment mode: Stripe when STRIPE_SECRET_KEY is set; sandbox (simulated, no charge) outside production or when
 * PAYMENT_SANDBOX=1; otherwise "office": the broker sends the agent a payment link himself and records the payment
 * from the one-click link in his email (Antony, 4 Dec 2026: he helps each agent pay).
 */
export function paymentMode(): "stripe" | "sandbox" | "office" {
  if (process.env.STRIPE_SECRET_KEY) return "stripe";
  if (process.env.PAYMENT_MODE === "office") return "office"; // lets tests and previews run the production path
  if (process.env.VERCEL_ENV !== "production" || process.env.PAYMENT_SANDBOX === "1") return "sandbox";
  return "office";
}

/** Optional fixed payment link (Square, PayPal, Stripe Payment Link...) shown to the agent in "office" mode. */
export function paymentLinkUrl() {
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
  const pay = { at: new Date().toISOString(), ref, mode };
  const paidToken = agentToken(tok.a, "paid", { sig: tok.sig, pay });
  const onboardingUrl = `${origin}/join/onboarding?t=${encodeURIComponent(paidToken)}`;
  const paidRef: AgentToken = { ...tok, st: "paid", pay };
  const affiliateUrl = `${origin}/join/review?t=${encodeURIComponent(brokerToken(tok.a, [], { act: "affiliate", ref: paidRef }))}`;
  await Promise.all([
    send(mailPaid(tok.a, onboardingUrl, ref, mode), "[onboarding:paid]"),
    send(mailPaidBroker(tok.a, ref, mode, affiliateUrl), "[onboarding:paid-broker]"),
    logRecord({ id: tok.a.id, status: "Paid - license transfer in progress", name: `${tok.a.first} ${tok.a.last}`, email: tok.a.email, detail: { payment: `${mode}:${ref}`, paidAt: pay.at } }),
  ]);
  return { paidToken, onboardingUrl };
}

export async function completeAffiliation(ref: AgentToken, origin: string) {
  const affToken = agentToken(ref.a, "affiliated", { sig: ref.sig, pay: ref.pay, aff: { at: new Date().toISOString() } });
  const voUrl = `${origin}/api/virtual-office?t=${encodeURIComponent(affToken)}`;
  const [agentMailed] = await Promise.all([
    send(mailAffiliated(ref.a, voUrl), "[onboarding:affiliated]"),
    send(mailAffiliatedOffice(ref.a, voUrl), "[onboarding:affiliated-office]"),
    logRecord({ id: ref.a.id, status: "Affiliated - Virtual Office active", name: `${ref.a.first} ${ref.a.last}`, email: ref.a.email, detail: { affiliatedAt: new Date().toISOString() } }),
  ]);
  return { voUrl, agentMailed };
}
