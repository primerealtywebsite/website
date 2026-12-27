/**
 * Release candidate only. No live routes, network calls, or migration of existing advisors.
 * Callers must establish a new applicant's identity, released packet, and broker approval.
 * The ledger is authoritative; a signed link alone must NEVER create a billing record.
 */
import { randomUUID } from "node:crypto";
import {bindCatalog, type CatalogBinding} from "./future-billing-catalog";
import { billingAction, checkoutPlan, checkoutMatches, subscriptionMatches, verifyWebhook, feeCents, type BillingSnapshot, type FeePurpose } from "./billing-policy";

type Plan = ReturnType<typeof checkoutPlan>;
type Claim = { id:string; reservedAt:number; plan:Plan; sessionId?:string; reference?:string };
export type FutureBillingRecord = {
 version:number; applicantId:string; packetVersion:string; customerId:string; livemode:boolean;
 state:BillingSnapshot; claims:Partial<Record<FeePurpose,Claim>>;
};
export type BillingStore = {
 read(id:string):Promise<FutureBillingRecord|null>;
 // Atomically compare the record's version and replace it. False = concurrent change.
 cas(id:string, expected:number, record:FutureBillingRecord):Promise<boolean>;
};
export type CheckoutProvider = {
 create(plan:Plan):Promise<unknown>;
 session(id:string):Promise<unknown>;
 subscription(id:string):Promise<unknown>;
 invoice(id:string):Promise<unknown>;
};
type Config = { packetVersion:string; origin:string; livemode:boolean; liveAuthorized?:boolean; now?:()=>number; catalog?:CatalogBinding; returnPath?:string };
type Result = { action:"checkout"; url:string } | { action:"wait"|"complete"|"review"|"blocked" };
const obj=(x:unknown):Record<string,unknown>=>x&&typeof x==="object"&&!Array.isArray(x)?x as Record<string,unknown>:{};
const idOk=(x:unknown,prefix:string):x is string=>typeof x==="string"&&x.startsWith(prefix)&&/^[A-Za-z0-9_]+$/.test(x);
const validApplicant=(id:string)=>/^P1-[A-Z0-9]{6}$/.test(id);
const RETRY_LIMIT=20*60*60*1000; // safely below provider's 24-hour minimum retention
const review:Result={action:"review"};

export function futureBilling(store:BillingStore,provider:CheckoutProvider,cfg:Config){
 const now=cfg.now??Date.now;
 const base=new URL(cfg.origin);
 const returnPath=cfg.returnPath??"/join/onboarding";
 if(!/^\/[a-zA-Z0-9/\-]+$/.test(returnPath))throw Error("Invalid checkout return path");
 // Live requires an explicit independently gated release and validated live catalog.
 if((cfg.livemode===true&&(!cfg.liveAuthorized||cfg.catalog?.livemode!==true))||(cfg.livemode===false&&cfg.catalog?.livemode===true)||base.protocol!=="https:"||base.origin!==cfg.origin||!cfg.packetVersion||cfg.packetVersion.startsWith("legacy")) throw Error("Isolated new applicant billing only");
 const load=async(id:string)=>{
   if(!validApplicant(id))return null;
   const record=await store.read(id);
   return record?.applicantId===id&&record.packetVersion===cfg.packetVersion&&record.livemode===cfg.livemode&&idOk(record.customerId,"cus_")?record:null;
 };
 const save=(old:FutureBillingRecord,next:FutureBillingRecord)=>store.cas(old.applicantId,old.version,{...next,version:old.version+1});
 // Provisioning is intentionally an explicit, separate broker-only service operation.
 // No existing records may ever be reinitialized or overwritten.
 async function enrollNew(input:{applicantId:string;packetVersion:string;customerId:string;verifiedNewEnrollment:boolean;verifiedSignedPacket:boolean}){
   if(!input.verifiedNewEnrollment||!input.verifiedSignedPacket||input.packetVersion!==cfg.packetVersion||!validApplicant(input.applicantId)||!idOk(input.customerId,"cus_"))return false;
   return store.cas(input.applicantId,0,{version:1,applicantId:input.applicantId,packetVersion:input.packetVersion,customerId:input.customerId,livemode:cfg.livemode,state:{verified:true,stage:"signed",onboarding:"due",platform:"due",monthlyAuthorized:false},claims:{}});
 }
 // Used after broker independently confirms affiliation and applicant's recurring-payment consent.
 async function authorizeMonthly(id:string,verifiedAffiliation:boolean,verifiedConsent:boolean){
   const r=await load(id);
   if(!r||!verifiedAffiliation||!verifiedConsent||r.state.stage!=="paid"||r.state.onboarding!=="paid"||r.state.platform!=="due")return false;
   return save(r,{...r,state:{...r.state,stage:"affiliated",monthlyAuthorized:true}});
 }
 function ownedSession(s:Record<string,unknown>,r:FutureBillingRecord,purpose:FeePurpose,c:Claim){
   const md=obj(s.metadata);
   return s.object==="checkout.session"&&idOk(s.id,cfg.livemode?"cs_live_":"cs_test_")&&(!c.sessionId||s.id===c.sessionId)&&s.livemode===cfg.livemode&&
     s.customer===r.customerId&&s.client_reference_id===r.applicantId&&md.applicant===r.applicantId&&md.prime1_fee===purpose&&md.claim===c.id&&
     s.mode===(purpose==="platform"?"subscription":"payment")&&s.currency==="usd"&&s.amount_total===feeCents(purpose)&&s.amount_subtotal===feeCents(purpose);
 }
 async function reconcile(id:string,purpose:FeePurpose):Promise<Result>{
   for(let attempt=0;attempt<6;attempt++){
     const r=await load(id);
     if(!r)return review;
     const action=billingAction(r.state,purpose);
     if(action==="already_complete")return {action:"complete"};
     if(action==="blocked")return {action:"blocked"};
     if(action==="review")return review;
     const c=r.claims[purpose];
     if(!c?.sessionId)return review;
     const s=obj(await provider.session(c.sessionId));
     if(!ownedSession(s,r,purpose,c))return review;
     if(s.status==="open"&&s.payment_status==="unpaid"){
       if(r.state[purpose]==="payment_pending")return review;
       try{
         const u=new URL(String(s.url));
         if(u.protocol!=="https:"||u.hostname!=="checkout.stripe.com"||u.username||u.password)return review;
         return {action:"checkout",url:u.toString()};
       }catch{return review;}
     }
     if(s.status==="expired")return review; // must reconcile manually, never silently create another session
     if(s.status!=="complete")return review;
     const expected={purpose,applicantId:id,stripeCustomerId:r.customerId,claimId:c.id,sessionId:c.sessionId,livemode:cfg.livemode};
     let confirmed=checkoutMatches(s,expected);
     if(confirmed&&purpose==="platform"){
       const sub=obj(await provider.subscription(String(s.subscription)));
       if(!idOk(sub.latest_invoice,"in_"))confirmed=false;
       else confirmed=subscriptionMatches(sub,await provider.invoice(sub.latest_invoice),expected,String(s.subscription));
     }
     if(!confirmed){
       if(s.payment_status!=="unpaid"&&s.payment_status!=="paid")return review;
       if(r.state[purpose]==="payment_pending")return {action:"wait"};
       if(await save(r,{...r,state:{...r.state,[purpose]:"payment_pending"}}))return {action:"wait"};
       continue;
     }
     const updated:FutureBillingRecord={...r,state:{...r.state,[purpose]:purpose==="onboarding"?"paid":"active",stage:purpose==="onboarding"?"paid":r.state.stage},claims:{...r.claims,[purpose]:{...c,reference:String(purpose==="onboarding"?s.payment_intent:s.subscription)}}};
     if(await save(r,updated))return {action:"complete"};
   }
   return review;
 }
 async function start(id:string,purpose:FeePurpose):Promise<Result>{
   for(let i=0;i<8;i++){
     let r=await load(id);
     if(!r)return review;
     const action=billingAction(r.state,purpose);
     if(action==="already_complete")return {action:"complete"};
     if(action==="blocked")return {action:"blocked"};
     if(action==="review")return review;
     let claim=r.claims[purpose];
     if(claim?.sessionId)return reconcile(id,purpose);
     if(!claim){
       if(action!=="start")return review;
       const claimId=randomUUID();
       const plan=checkoutPlan({purpose,state:r.state,applicantId:id,stripeCustomerId:r.customerId,claimId,
        successUrl:base.origin+returnPath+"?checkout=returned",cancelUrl:base.origin+returnPath+"?checkout=cancelled"});
       plan.fields["payment_method_types[0]"]="card";
       plan.fields["payment_method_types[1]"]="us_bank_account";
       if(cfg.catalog)plan.fields=bindCatalog(plan.fields,purpose,cfg.catalog);
       const nextClaim={id:claimId,reservedAt:now(),plan};
       // Persist the exact request and stable idempotency key BEFORE contacting the provider.
       if(!await save(r,{...r,claims:{...r.claims,[purpose]:nextClaim}}))continue;
       r=await load(id);
       claim=r?.claims[purpose];
       if(!r||!claim)return review;
     }
     // An interrupted/ambiguous request can only be retried with its original plan.
     if(now()-claim.reservedAt>=RETRY_LIMIT||now()<claim.reservedAt)return review;
     if(billingAction(r.state,purpose)!=="start")return review;
     const response=obj(await provider.create(claim.plan));
     if(!ownedSession(response,r,purpose,claim)||!idOk(response.id,cfg.livemode?"cs_live_":"cs_test_"))return review;
     const current=await load(id);
     if(!current||current.claims[purpose]?.id!==claim.id)return review;
     if(current.claims[purpose]?.sessionId){
       if(current.claims[purpose]?.sessionId!==response.id)return review;
       return reconcile(id,purpose);
     }
     if(billingAction(current.state,purpose)!=="start")return review;
     if(await save(current,{...current,state:{...current.state,[purpose]:"checkout_open"},claims:{...current.claims,[purpose]:{...claim,sessionId:response.id}}}))return reconcile(id,purpose);
   }
   return review;
 }
 // Webhook body must be authenticated before looking up any record. Events are signals,
 // not proof of payment: reconcile from a fresh provider fetch. No public route enabled.
 async function handleCheckoutEvent(raw:string,signature:string,secret:string):Promise<Result|{action:"ignored"}>{
   const event=verifyWebhook(raw,signature,secret,Math.floor(now()/1000));
   if(event.livemode!==cfg.livemode||!["checkout.session.completed","checkout.session.async_payment_succeeded","checkout.session.async_payment_failed","checkout.session.expired"].includes(String(event.type)))return {action:"ignored"};
   const e=obj(obj(event.data).object), md=obj(e.metadata);
   if(typeof md.applicant!=="string"||!validApplicant(md.applicant)||(md.prime1_fee!=="onboarding"&&md.prime1_fee!=="platform")||!idOk(e.id,cfg.livemode?"cs_live_":"cs_test_"))return {action:"ignored"};
   const id=md.applicant,purpose=md.prime1_fee;
   for(let i=0;i<6;i++){
     const r=await load(id),c=r?.claims[purpose];
     if(!r||!c||c.id!==md.claim||e.customer!==r.customerId||(c.sessionId&&e.id!==c.sessionId))return {action:"ignored"};
     // If the provider completed but the original response was lost, a signed event may
     // recover that same reserved session. It must independently match every ledger field.
     if(!c.sessionId){
       if(billingAction(r.state,purpose)!=="start")return review;
       const fetched=obj(await provider.session(e.id));
       if(!ownedSession(fetched,r,purpose,c)||fetched.id!==e.id)return review;
       if(!await save(r,{...r,state:{...r.state,[purpose]:"checkout_open"},claims:{...r.claims,[purpose]:{...c,sessionId:e.id}}}))continue;
     }
     const result=await reconcile(id,purpose);
     if((event.type==="checkout.session.async_payment_failed"||event.type==="checkout.session.expired")&&result.action!=="complete")return review;
     return result;
   }
   return review;
 }
 return {enrollNew,authorizeMonthly,start,reconcile,handleCheckoutEvent};
}
