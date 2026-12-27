import "server-only";
import { pipelineMode } from "./pipeline-store";
import { studioMode } from "@/lib/listing-studio/store";
import { ACTIVE_PACKET_VERSION, correctedSigningOpen } from "@/lib/onboarding-docs";

// Existing live catalog, independently verified in the company's Stripe dashboard.
// These are nonsecret object identifiers; never use a live account or a live key in tests.
export const LIVE_BILLING_CATALOG = {
  accountId:"acct_1SKhnYF7KVqOWWto",
  onboardingPriceId:"price_1UemgvF7KVqOWWtomXbZCJOg",
  monthlyPriceId:"price_1UrEAFF7KVqOWWtoBzaLxI3k",
} as const;
export const LIVE_BILLING_ORIGIN="https://www.prime1realty.net";
// The apex is the existing configured domain, but redirects to www. Stripe callbacks and return cookies must use the canonical host directly.
export const billingOrigin=()=>process.env.VERCEL_ENV==="production"?LIVE_BILLING_ORIGIN:(process.env.PRIME1_BILLING_ORIGIN||"");
export const APPROVED_RELEASE_CANDIDATE="2026.12.27-R3";
export type IntegratedBillingMode="test"|"live"|"disabled";

/** Collection is fail-closed. Production cannot be enabled by merely setting a key.
 * The immutable signed packet, private ledgers, restricted live credential, verified
 * catalog configuration, authenticated callback and explicit release switch are all required.
 */
export function integratedBillingMode():IntegratedBillingMode {
  if(process.env.VERCEL_ENV==="production"){
    const ready=ACTIVE_PACKET_VERSION===APPROVED_RELEASE_CANDIDATE && correctedSigningOpen() &&
      process.env.PRIME1_LIVE_BILLING_RELEASE===APPROVED_RELEASE_CANDIDATE &&
      pipelineMode()==="blob" && studioMode()==="blob" &&
      /^rk_live_[A-Za-z0-9_]{16,}$/.test(process.env.PRIME1_STRIPE_LIVE_KEY||"") &&
      ["https://prime1realty.net",LIVE_BILLING_ORIGIN].includes(process.env.PRIME1_BILLING_ORIGIN||"") &&
      /^pmc_[A-Za-z0-9]+$/.test(process.env.PRIME1_LIVE_BILLING_PAYMENT_CONFIG||"") &&
      /^whsec_[A-Za-z0-9_]{16,}$/.test(process.env.PRIME1_LIVE_BILLING_WEBHOOK_SECRET||"") &&
      !process.env.EMAIL_OUTBOX && !process.env.FUTURE_BILLING_TEST;
    return ready?"live":"disabled";
  }
  if(!process.env.VERCEL && !process.env.VERCEL_ENV && !process.env.STRIPE_SECRET_KEY &&
    process.env.FUTURE_BILLING_TEST==="1" && !!process.env.EMAIL_OUTBOX &&
    pipelineMode()==="local" && studioMode()==="local" &&
    /^(sk|rk)_test_[A-Za-z0-9_]{16,}$/.test(process.env.PRIME1_STRIPE_SANDBOX_KEY||"") &&
    /^https:\/\/[a-z0-9.-]+(?::\d+)?$/.test(process.env.PRIME1_BILLING_ORIGIN||""))return "test";
  return "disabled";
}
export const integratedBillingEnabled=()=>integratedBillingMode()!=="disabled";
export const billingWebhookSecret=()=>integratedBillingMode()==="live"?process.env.PRIME1_LIVE_BILLING_WEBHOOK_SECRET:integratedBillingMode()==="test"?process.env.PRIME1_BILLING_WEBHOOK_SECRET:undefined;
