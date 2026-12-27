/**
 * Billing release candidate: pure validation and policy only; no live Stripe calls.
 * Production routes must use a durable atomic reservation + verified Stripe records.
 * Never infer unpaid status from an old signing token or missing historical data.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { OFFER } from "@/config/offer";

export type FeePurpose = "onboarding" | "platform";
type FeeStatus = "unknown" | "due" | "checkout_open" | "payment_pending" | "paid" | "active" | "cancelled";
export type BillingSnapshot = {
  verified: boolean;
  stage: "pending" | "approved" | "signed" | "paid" | "affiliated" | "separated";
  onboarding: FeeStatus;
  platform: FeeStatus;
  monthlyAuthorized: boolean;
};
export type BillingAction = "start" | "resume" | "wait" | "already_complete" | "review" | "blocked";

export function billingAction(state: BillingSnapshot, purpose: FeePurpose): BillingAction {
  if (!state.verified) return "review";
  if (state.stage === "separated") return "blocked";
  const status = purpose === "onboarding" ? state.onboarding : state.platform;
  if (status === "paid" || status === "active") return "already_complete";
  if (status === "unknown" || status === "cancelled") return "review";
  if (purpose === "onboarding") {
    if (state.stage !== "signed") return "blocked";
  } else {
    if (state.stage !== "affiliated" || state.onboarding !== "paid" || !state.monthlyAuthorized) return "blocked";
  }
  if (status === "checkout_open") return "resume";
  if (status === "payment_pending") return "wait";
  return status === "due" ? "start" : "review";
}

export const feeCents = (purpose: FeePurpose) => Math.round((purpose === "onboarding" ? OFFER.fees.onboarding : OFFER.fees.techMonthly) * 100);

type CheckoutPlanInput = {
  purpose: FeePurpose;
  state: BillingSnapshot;
  applicantId: string; // verified server record, not a value from an untrusted form
  stripeCustomerId: string; // verified provider customer tied to the same applicant
  claimId: string; // persisted random UUID reserved atomically BEFORE requesting Checkout
  successUrl: string;
  cancelUrl: string;
};

/** Create the exact server-owned Checkout parameters only for a verified eligible record. */
export function checkoutPlan(input: CheckoutPlanInput) {
  if (billingAction(input.state, input.purpose) !== "start") throw Error("Billing is not eligible to start");
  if (!/^P1-[A-Z0-9]{6}$/.test(input.applicantId) || !/^cus_[A-Za-z0-9]+$/.test(input.stripeCustomerId)) throw Error("Invalid billing record");
  if (!/^[a-f0-9-]{36}$/i.test(input.claimId)) throw Error("Billing claim required");
  const success = new URL(input.successUrl.replace("{CHECKOUT_SESSION_ID}", "session-placeholder")), cancel = new URL(input.cancelUrl);
  if (success.protocol !== "https:" || cancel.protocol !== "https:" || success.origin !== cancel.origin || success.username || success.password || cancel.username || cancel.password) throw Error("Invalid checkout return origin");
  const monthly = input.purpose === "platform";
  const fields: Record<string,string> = {
    mode: monthly ? "subscription" : "payment",
    customer: input.stripeCustomerId,
    client_reference_id: input.applicantId,
    "metadata[applicant]": input.applicantId,
    "metadata[prime1_fee]": input.purpose,
    "metadata[claim]": input.claimId,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(feeCents(input.purpose)),
    "line_items[0][price_data][product_data][name]": monthly ? "Prime 1 Realty monthly technology and platform fee" : "Prime 1 Realty onboarding fee (one time)",
    allow_promotion_codes: "false",
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
  };
  if (monthly) {
    fields["line_items[0][price_data][recurring][interval]"] = "month";
    fields["line_items[0][price_data][recurring][interval_count]"] = "1";
    fields["subscription_data[metadata][applicant]"] = input.applicantId;
    fields["subscription_data[metadata][prime1_fee]"] = input.purpose;
    fields["subscription_data[metadata][claim]"] = input.claimId;
  }
  return { fields, idempotencyKey: "prime1-checkout-" + input.claimId };
}

type ExpectedCheckout = {
  purpose: FeePurpose;
  applicantId: string;
  stripeCustomerId: string;
  claimId: string;
  sessionId: string;
  livemode: boolean;
};
const object = (v:unknown):Record<string,unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string,unknown> : {};
const typedId = (v:unknown, prefix:string) => typeof v === "string" && v.startsWith(prefix);

/** Use only an independently fetched Stripe session; a browser redirect/event alone is not evidence. */
export function checkoutMatches(sessionValue: unknown, expected: ExpectedCheckout): boolean {
  const s = object(sessionValue), md = object(s.metadata);
  return s.object === "checkout.session" && s.id === expected.sessionId
    && typedId(s.id, expected.livemode ? "cs_live_" : "cs_test_")
    && s.livemode === expected.livemode && s.status === "complete" && s.payment_status === "paid"
    && s.mode === (expected.purpose === "onboarding" ? "payment" : "subscription")
    && s.currency === "usd" && s.amount_total === feeCents(expected.purpose)
    && s.amount_subtotal === feeCents(expected.purpose)
    && s.client_reference_id === expected.applicantId && s.customer === expected.stripeCustomerId
    && md.applicant === expected.applicantId && md.prime1_fee === expected.purpose && md.claim === expected.claimId
    && (expected.purpose === "onboarding" ? typedId(s.payment_intent, "pi_") : typedId(s.subscription, "sub_"));
}

/** Separately confirm the recurring subscription and first paid invoice before recording activation. */
export function subscriptionMatches(subscriptionValue:unknown, invoiceValue:unknown, expected:ExpectedCheckout, subscriptionId:string):boolean {
  if (expected.purpose !== "platform") return false;
  const sub = object(subscriptionValue), md=object(sub.metadata), invoice=object(invoiceValue), items=object(sub.items);
  const data = Array.isArray(items.data) ? items.data : [];
  const item = object(data[0]), price=object(item.price), recurring=object(price.recurring);
  const invoiceParent = object(invoice.parent), subscriptionDetails = object(invoiceParent.subscription_details);
  // Older API versions use invoice.subscription; newer versions expose parent.subscription_details.
  const invoiceSubscription = invoice.subscription ?? subscriptionDetails.subscription;
  return sub.object === "subscription" && sub.id === subscriptionId && sub.livemode === expected.livemode
    && sub.customer === expected.stripeCustomerId && sub.status === "active" && !sub.cancel_at_period_end
    && !sub.trial_end && md.applicant === expected.applicantId && md.prime1_fee === "platform" && md.claim === expected.claimId
    && !items.has_more && data.length === 1 && item.quantity === 1 && price.currency === "usd"
    && price.unit_amount === feeCents("platform") && recurring.interval === "month" && recurring.interval_count === 1
    && invoice.object === "invoice" && invoice.livemode === expected.livemode
    && invoice.customer === expected.stripeCustomerId && invoiceSubscription === subscriptionId
    && invoice.currency === "usd" && invoice.status === "paid" && invoice.amount_paid === feeCents("platform")
    && invoice.amount_due === feeCents("platform");
}

/** Verify raw-body Stripe webhook signatures before parsing. Five-minute tolerance; rotation allows multiple v1 values. */
export function verifyWebhook(rawBody:string, signature:string, secret:string, nowSeconds = Math.floor(Date.now()/1000)):Record<string,unknown> {
  if (!secret || !signature || rawBody.length > 1_000_000 || signature.length > 16_000) throw Error("Invalid webhook");
  const segments=signature.split(",").map(p=>p.trim());
  const stamps=segments.filter(p=>p.startsWith("t=")).map(p=>p.slice(2));
  const sigs=segments.filter(p=>p.startsWith("v1=")).map(p=>p.slice(3));
  if (stamps.length!==1 || !/^\d{1,12}$/.test(stamps[0])) throw Error("Invalid timestamp");
  if (Math.abs(nowSeconds-Number(stamps[0]))>300) throw Error("Expired webhook");
  const target=createHmac("sha256",secret).update(stamps[0]+"."+rawBody,"utf8").digest();
  if (!sigs.some(s=>/^[a-f0-9]{64}$/i.test(s)&&timingSafeEqual(Buffer.from(s,"hex"),target))) throw Error("Invalid webhook signature");
  const event=object(JSON.parse(rawBody));
  if (event.object!=="event" || !typedId(event.id,"evt_") || typeof event.type!=="string") throw Error("Invalid event");
  return event;
}
