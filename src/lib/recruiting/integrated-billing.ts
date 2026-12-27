import "server-only";
import { randomUUID } from "node:crypto";
import { read, write, hash, StudioError } from "@/lib/listing-studio/store";
import { ACTIVE_PACKET_VERSION, LEGACY_PACKET_VERSION } from "@/lib/onboarding-docs";
import { integratedBillingEnabled, integratedBillingMode, LIVE_BILLING_CATALOG, billingWebhookSecret, billingOrigin } from "./integrated-billing-config";
import { verifiedApproval, verifiedNewBilling } from "./approval-gate";
import { isolatedBillingStore, productionBillingStore } from "./future-billing-store";
import { futureBilling } from "./future-billing";
import { stripeBillingProvider } from "./stripe-sandbox-provider";
import { completePayment } from "./steps";
import { readPipeline } from "./pipeline-store";
import { agentToken, type AgentToken } from "./token";
import { verifyWebhook, type FeePurpose } from "./billing-policy";

type Binding = { version:number; applicantId:string; signed:AgentToken; claimId:string; reservedAt:number; customerId?:string; consentAt?:string; consentVersion?:string };
const key=(id:string)=>"integrated_billing_"+(integratedBillingMode()==="live"?"live_":"test_")+hash(id);
const consentVersion="monthly-59-usd-v1";
const bindRead=(id:string)=>read<Binding>(key(id));
const persist=async (old:Binding|null,next:Binding)=>{
 try{await write(key(next.applicantId),next,old?.version??0);return true;}
 catch(e){if(e instanceof StudioError&&e.status===409)return false;throw e;}
};
const isBound=(b:Binding,t:AgentToken)=>b.applicantId===t.a.id&&b.signed.a.email.toLowerCase()===t.a.email.toLowerCase()&&b.signed.approvalId===t.approvalId&&b.signed.packetVersion===t.packetVersion&&b.signed.sig?.at===t.sig?.at;
const inScope=(t:AgentToken)=>integratedBillingEnabled()&&t.packetVersion===ACTIVE_PACKET_VERSION&&t.packetVersion!==LEGACY_PACKET_VERSION&&!!t.approvalId&&!!t.sig;

async function connected(){
 if(!integratedBillingEnabled())throw Error("Integrated billing not enabled");
 const live=integratedBillingMode()==="live";
 const catalog=live?{...LIVE_BILLING_CATALOG,paymentConfigurationId:process.env.PRIME1_LIVE_BILLING_PAYMENT_CONFIG!,livemode:true}:{
 accountId:process.env.PRIME1_BILLING_ACCOUNT!,onboardingPriceId:process.env.PRIME1_BILLING_ONBOARDING_PRICE!,monthlyPriceId:process.env.PRIME1_BILLING_MONTHLY_PRICE!,paymentConfigurationId:process.env.PRIME1_BILLING_PAYMENT_CONFIG!,livemode:false};
 const sandbox=await stripeBillingProvider({secret:live?process.env.PRIME1_STRIPE_LIVE_KEY!:process.env.PRIME1_STRIPE_SANDBOX_KEY!,catalog,liveAuthorized:live});
 const store=live?productionBillingStore():isolatedBillingStore();
 const service=futureBilling(store,sandbox.provider,{packetVersion:ACTIVE_PACKET_VERSION,origin:billingOrigin(),livemode:live,liveAuthorized:live,catalog:sandbox.catalog,returnPath:"/api/onboarding/billing-return"});
 return {store,service,createCustomer:sandbox.createCustomer};
}
async function enrollment(t:AgentToken,connection:Awaited<ReturnType<typeof connected>>){
 if(!(await verifiedNewBilling(t)))return null;
 for(let i=0;i<8;i++){
  let b=await bindRead(t.a.id);
  if(!b){
   const initial:Binding={version:1,applicantId:t.a.id,signed:t,claimId:randomUUID(),reservedAt:Date.now()};
   if(!await persist(null,initial))continue;
   b=initial;
  }
  if(!isBound(b,t))return null;
  if(!b.customerId){
   if(Date.now()-b.reservedAt>=20*60*60*1000 || Date.now()<b.reservedAt)return null;
   const customerId=await connection.createCustomer({applicantId:t.a.id,approvalId:t.approvalId!,email:t.a.email,claimId:b.claimId});
   if(!await persist(b,{...b,customerId,version:b.version+1}))continue;
   b={...b,customerId,version:b.version+1};
  }
  let record=await connection.store.read(t.a.id);
  if(!record){
   await connection.service.enrollNew({applicantId:t.a.id,packetVersion:t.packetVersion!,customerId:b.customerId!,verifiedNewEnrollment:true,verifiedSignedPacket:true});
   record=await connection.store.read(t.a.id);
  }
  if(!record||record.customerId!==b.customerId||record.packetVersion!==t.packetVersion)return null;
  return b;
 }
 return null;
}
async function existingPaid(t:AgentToken,ref:string){
 const mode=integratedBillingMode()==="live"?"stripe":"sandbox";
 const rows=await readPipeline().catch(()=>[]);
 const row=rows.find(r=>r.id===t.a.id&&r.email===t.a.email.toLowerCase());
 const event=row?.history.find(e=>e.status==="Paid - license transfer in progress"&&e.detail.approvalId===t.approvalId&&e.detail.packetVersion===t.packetVersion&&e.detail.payment===mode+":"+ref);
 if(!event||!event.detail.paidAt)return null;
 return agentToken(t.a,"paid",{sig:t.sig,packetVersion:t.packetVersion,approvalId:t.approvalId,pay:{at:event.detail.paidAt,ref,mode}});
}
async function publishPaid(t:AgentToken,connection:Awaited<ReturnType<typeof connected>>){
 const r=await connection.store.read(t.a.id),ref=r?.claims.onboarding?.reference;
 if(!r||r.state.onboarding!=="paid"||!ref)return {action:"review" as const};
 const existing=await existingPaid(t,ref);
 if(existing)return {action:"complete" as const,t:existing};
 const result=await completePayment(t,billingOrigin(),ref,integratedBillingMode()==="live"?"stripe":"sandbox");
 return result?{action:"complete" as const,t:result.paidToken}:{action:"review" as const};
}
/** Browser requests never specify an amount, provider customer, session ID or claim. */
export async function onboardingPayment(t:AgentToken,poll=false){
 if(!inScope(t)||t.st!=="signed")return {action:"blocked" as const};
 const c=await connected();
 let b=await bindRead(t.a.id);
 if(b&&!isBound(b,t))return {action:"review" as const};
 const r=b?await c.store.read(t.a.id):null;
 if(r?.state.onboarding==="paid")return publishPaid(t,c);
 if(!(await verifiedNewBilling(t)))return {action:"blocked" as const};
 if(poll&&!b)return {action:"review" as const};
 if(!b||!r){b=await enrollment(t,c);if(!b)return {action:"review" as const};}
 const result=poll?await c.service.reconcile(t.a.id,"onboarding"):await c.service.start(t.a.id,"onboarding");
 return result.action==="complete"?publishPaid(t,c):result;
}
export async function monthlyPayment(t:AgentToken,consent=false,poll=false){
 if(!inScope(t)||t.st!=="affiliated"||!(await verifiedApproval(t,"monthly")))return {action:"blocked" as const};
 let b=await bindRead(t.a.id);
 if(!b||!isBound(b,t)||!b.customerId)return {action:"review" as const};
 const c=await connected();
 const r=await c.store.read(t.a.id);
 if(!r||r.customerId!==b.customerId||r.claims.onboarding?.reference!==t.pay?.ref||r.state.onboarding!=="paid")return {action:"blocked" as const};
 if(!b.consentAt){
  if(!consent||poll)return {action:"blocked" as const};
  const next={...b,version:b.version+1,consentAt:new Date().toISOString(),consentVersion};
  if(!await persist(b,next))return {action:"review" as const};
  b=next;
 }
 if(b.consentVersion!==consentVersion)return {action:"review" as const};
 if(r.state.stage==="paid"&&!await c.service.authorizeMonthly(t.a.id,true,true))return {action:"review" as const};
 return poll?c.service.reconcile(t.a.id,"platform"):c.service.start(t.a.id,"platform");
}
/** Signed provider callback; independently fetched Checkout record is the proof.
 * The original signed applicant reference is stored encrypted, never in Stripe metadata.
 */
export async function billingWebhook(raw:string,signature:string){
 const secret=billingWebhookSecret();
 if(!integratedBillingEnabled()||!secret)throw Error("Webhook disabled");
 const event=verifyWebhook(raw,signature,secret);
 if(event.livemode!==(integratedBillingMode()==="live"))return {action:"ignored" as const};
 const data=event.data as {object?:{metadata?:{applicant?:string;prime1_fee?:FeePurpose}}}|undefined;
 const id=data?.object?.metadata?.applicant,purpose=data?.object?.metadata?.prime1_fee;
 if(!id||!/^P1-[A-Z0-9]{6}$/.test(id)||!["onboarding","platform"].includes(purpose||""))return {action:"ignored" as const};
 const b=await bindRead(id);if(!b)return {action:"ignored" as const};
 const c=await connected();
 const result=await c.service.handleCheckoutEvent(raw,signature,secret);
 if(result.action==="complete"&&purpose==="onboarding")return publishPaid(b.signed,c);
 return result;
}
