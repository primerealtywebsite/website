import "server-only";
import type { CheckoutProvider } from "./future-billing";
import { validatedCatalog, type CatalogBinding } from "./future-billing-catalog";

type SandboxConfig = { secret: string; catalog: CatalogBinding };
type ProviderConfig=SandboxConfig&{liveAuthorized?:boolean};
type StripeObject = Record<string, unknown>;
const allowed = (id: string, prefix: string) => id.startsWith(prefix) && /^[a-zA-Z0-9_]+$/.test(id);
const base = "https://api.stripe.com/v1/";

/**
 * Stripe test-mode transport. It cannot consume a production key or create real
 * charges. The provider account and all catalog records are confirmed before
 * issuing any Checkout requests. No key or provider response is logged.
 */
export async function stripeBillingProvider(config: ProviderConfig, transport: typeof fetch = fetch): Promise<{provider: CheckoutProvider; catalog: CatalogBinding; createCustomer: (input:{applicantId:string;approvalId:string;email:string;claimId:string})=>Promise<string>}> {
  const live=config.catalog.livemode===true;
  if(live?(!config.liveAuthorized||!/^rk_live_[A-Za-z0-9_]{16,}$/.test(config.secret)):(!/^(sk|rk)_test_[A-Za-z0-9_]{16,}$/.test(config.secret)||config.catalog.livemode!==false))
    throw Error("Stripe sandbox credentials or explicitly authorized restricted live credentials required");
  const idFor = (id:string,prefix:string) => {
    if (!allowed(id,prefix)) throw Error("Invalid Stripe sandbox object identifier");
    return encodeURIComponent(id);
  };
  const get = async (path:string, fields?:Record<string,string>, idempotencyKey?:string, account=false):Promise<StripeObject> => {
    const headers:Record<string,string> = {Authorization:"Bearer "+config.secret};
    if (fields) {
      if (!idempotencyKey || !/^prime1-(checkout|customer)-[a-f0-9-]{36}$/i.test(idempotencyKey)) throw Error("Reserved Checkout idempotency key required");
      headers["Content-Type"]="application/x-www-form-urlencoded";
      headers["Idempotency-Key"]=idempotencyKey;
    }
    let result:Response;
    try {
      result=await transport(base+path,{method:fields?"POST":"GET",headers,body:fields?new URLSearchParams(fields):undefined,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(20000)});
    } catch { throw Error("Stripe sandbox connection unavailable"); }
    if (!result.ok) throw Error("Stripe sandbox request unsuccessful");
    const value=await result.json().catch(()=>null) as StripeObject|null;
    if (!value || typeof value!=="object" || Array.isArray(value) || (!account && value.livemode!==live)) throw Error("Unverified Stripe sandbox response");
    return value;
  };
  const c=config.catalog;
  const [account,onboarding,monthly,payments]=await Promise.all([
    get("account",undefined,undefined,true),
    get("prices/"+idFor(c.onboardingPriceId,"price_")),
    get("prices/"+idFor(c.monthlyPriceId,"price_")),
    get("payment_method_configurations/"+idFor(c.paymentConfigurationId,"pmc_")),
  ]);
  const catalog=validatedCatalog(c,onboarding,monthly,payments,account);
  const provider:CheckoutProvider={
    async create(plan) {
      const f=plan.fields, purpose=f["metadata[prime1_fee]"];
      if (!(purpose==="onboarding" || purpose==="platform") || f.mode!==(purpose==="onboarding"?"payment":"subscription") ||
          f["line_items[0][price]"]!==(purpose==="onboarding"?catalog.onboardingPriceId:catalog.monthlyPriceId) ||
          f["line_items[0][quantity]"]!=="1" || f.payment_method_configuration!==catalog.paymentConfigurationId ||
          !allowed(f.customer||"","cus_") || Object.keys(f).some(k=>k.startsWith("line_items") && k!=="line_items[0][price]" && k!=="line_items[0][quantity]"))
        throw Error("Checkout plan differs from verified catalog");
      return get("checkout/sessions",f,plan.idempotencyKey);
    },
    session:id=>get("checkout/sessions/"+idFor(id,live?"cs_live_":"cs_test_")),
    subscription:id=>get("subscriptions/"+idFor(id,"sub_")),
    invoice:id=>get("invoices/"+idFor(id,"in_")),
  };
  async function createCustomer(input:{applicantId:string;approvalId:string;email:string;claimId:string}){
    if(!/^P1-[A-Z0-9]{6}$/.test(input.applicantId)||!(/^[a-f0-9-]{36}$/i.test(input.approvalId))||!(/^[a-f0-9-]{36}$/i.test(input.claimId))||!input.email.includes("@"))throw Error("Invalid customer enrollment");
    const c=await get("customers",{email:input.email,"metadata[applicant]":input.applicantId,"metadata[approval]":input.approvalId,"metadata[claim]":input.claimId},"prime1-customer-"+input.claimId);
    const md=c.metadata as Record<string,unknown>|undefined;
    if(c.object!=="customer"||typeof c.id!=="string"||!allowed(c.id,"cus_")||c.email!==input.email||md?.applicant!==input.applicantId||md?.approval!==input.approvalId||md?.claim!==input.claimId)throw Error("Unverified customer");
    return c.id;
  }
  return {provider,catalog,createCustomer};
}

/** The original sandbox entry point can never receive a production credential. */
export async function stripeSandboxProvider(config:SandboxConfig,transport:typeof fetch=fetch){
 if(config.catalog.livemode!==false)throw Error("Stripe sandbox catalog required");
 return stripeBillingProvider(config,transport);
}
