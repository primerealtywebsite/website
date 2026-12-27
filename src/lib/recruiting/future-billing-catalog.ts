/** New applicant Checkout catalog binding. This module contains no credentials and makes no network calls.
 *  Verify the price and configuration from provider GET responses at release time, never trust the ID alone.
 */
import { feeCents, type FeePurpose } from "./billing-policy";
type Obj=Record<string,unknown>;
const obj=(v:unknown):Obj=>v&&typeof v==="object"&&!Array.isArray(v)?v as Obj:{};
export type CatalogBinding={accountId:string;onboardingPriceId:string;monthlyPriceId:string;paymentConfigurationId:string;livemode:boolean};
const id=(v:unknown,prefix:string)=>typeof v==="string"&&v.startsWith(prefix)&&/^[A-Za-z0-9_]+$/.test(v);
export function validatedCatalog(binding:CatalogBinding, onboardingValue:unknown, monthlyValue:unknown, configValue:unknown, accountValue:unknown):CatalogBinding{
 if(!id(binding.accountId,"acct_")||!id(binding.onboardingPriceId,"price_")||!id(binding.monthlyPriceId,"price_")||binding.onboardingPriceId===binding.monthlyPriceId||!id(binding.paymentConfigurationId,"pmc_"))throw Error("Invalid catalog identifiers");
 const a=obj(accountValue),o=obj(onboardingValue),m=obj(monthlyValue),c=obj(configValue);
 const price=(p:Obj,priceId:string,purpose:FeePurpose)=>{
  const recur=obj(p.recurring);
  return p.object==="price"&&p.id===priceId&&p.active===true&&p.livemode===binding.livemode&&p.currency==="usd"&&p.unit_amount===feeCents(purpose)&&p.billing_scheme==="per_unit"&&
   (purpose==="onboarding"?p.type==="one_time"&&p.recurring===null:p.type==="recurring"&&recur.interval==="month"&&recur.interval_count===1&&recur.usage_type==="licensed");
 };
 const on=(v:unknown)=>obj(obj(v).display_preference).value==="on"&&obj(v).available===true;
 if(a.object!=="account"||a.id!==binding.accountId||!price(o,binding.onboardingPriceId,"onboarding")||!price(m,binding.monthlyPriceId,"platform")||
   c.object!=="payment_method_configuration"||c.id!==binding.paymentConfigurationId||c.active!==true||c.is_default!==false||c.livemode!==binding.livemode||!on(c.card)||!on(c.us_bank_account))throw Error("Catalog verification failed");
 return Object.freeze({...binding});
}
/** Use the verified existing price IDs and explicit non-default payment configuration, not ad hoc price creation. */
export function bindCatalog(fields:Record<string,string>,purpose:FeePurpose,binding:CatalogBinding):Record<string,string>{
 if(fields.mode!==(purpose==="onboarding"?"payment":"subscription"))throw Error("Checkout mode mismatch");
 const result=Object.fromEntries(Object.entries(fields).filter(([k])=>!k.startsWith("line_items[0][price_data]")&&!k.startsWith("payment_method_types[")));
 result["line_items[0][price]"]=purpose==="onboarding"?binding.onboardingPriceId:binding.monthlyPriceId;
 result.payment_method_configuration=binding.paymentConfigurationId;
 // The isolated configuration supports card and ACH; explicitly suppress other
 // non-card payment methods available by default. Wallets are handled by the
 // provider's configuration, not by exclusion flags.
 for(const [i,method] of ["amazon_pay","cashapp","bancontact","blik","eps","affirm","klarna"].entries())result["excluded_payment_method_types["+i+"]"]=method;
 return result;
}
