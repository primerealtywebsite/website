import "server-only";
import { randomBytes } from "node:crypto";
import { read, write, list, hash, studioMode, StudioError } from "@/lib/listing-studio/store";
import { applicantId, readAgent, readOfficeToken, issueOfficeToken, type Applicant, type Stage, type AgentToken } from "@/lib/recruiting/token";
import { validId } from "@/lib/recruiting/pipeline-model";

export type AccessState = "review" | "invited" | "active" | "suspended" | "revoked";
export type AccessAction = "record" | "issue" | "suspend" | "revoke";
export type HistoricalStage = "Unknown" | "Application received" | "Affiliation reported" | "Records verified";
type Audit = {at:string; action:AccessAction|"redeem"; note:string; historicalStage?:HistoricalStage; evidence?:string};
export type AccessRecord = {
  version:number; applicant:Applicant; state:AccessState; historicalStage:HistoricalStage;
  evidence:string; history:Audit[]; generation:string; invite?:{digest:string; expires:number};
};
const prefix="advisor_access_";
const key=(id:string)=>prefix+id.replace("-","_");
const unavailable=()=>new StudioError(503,"Advisor access register unavailable. No access changes were made.");
export const accessConfigured=()=>studioMode()!=="disabled";
export async function getRecord(id:string):Promise<AccessRecord|null>{
  if(!validId(id)) return null;
  if(!accessConfigured()) throw unavailable();
  return read<AccessRecord>(key(id));
}
export async function accessRecords():Promise<AccessRecord[]>{
  let after=""; const records:AccessRecord[]=[];
  for(let n=0;n<100;n++){
    const ids=await list(prefix,after,100);
    const batch=await Promise.all(ids.map(id=>read<AccessRecord>(id)));
    if(batch.some(r=>!r))throw unavailable();
    records.push(...batch as AccessRecord[]);
    if(ids.length<100)return records;
    after=ids[ids.length-1];
  }
  throw unavailable();
}
const sameIdentity=(a:Applicant,b:Applicant)=>a.id===b.id&&a.email.toLowerCase()===b.email.toLowerCase();
async function authorized(tok:AgentToken|null, office:boolean):Promise<AgentToken|null>{
  if(!tok)return null;
  // Preserve the existing workflow on installations where the access register has
  // never been enabled. On the live brokerage, unavailable storage fails closed.
  if(!accessConfigured())return process.env.VERCEL_ENV==="production"||tok.voGeneration?null:tok;
  try{
    const rec=await getRecord(tok.a.id);
    if(!rec)return tok.voGeneration?null:tok;
    if(!sameIdentity(rec.applicant,tok.a))return null;
    if(tok.voGeneration)return office&&rec.state==="active"&&rec.generation===tok.voGeneration?tok:null;
    return rec.state==="review"?tok:null;
  }catch{return null;}
}
export const readOfficeAgent=(token:string|null|undefined)=>authorized(readOfficeToken(token),true);
export const readRecruitingAgent=(token:string|null|undefined,allowed:readonly Stage[])=>authorized(readAgent(token,allowed),false);

export async function changeAccess(input:{applicant:Applicant; expected:number; action:AccessAction; historicalStage:HistoricalStage; evidence:string; note:string; verified:boolean}){
  const {applicant:a,action,expected,historicalStage,evidence,note,verified}=input;
  // Original applicant email, not an alias, is the stable recruiting identity.
  if(!validId(a.id)||applicantId(a.email)!==a.id)throw new StudioError(400,"Applicant ID must match the original application email.");
  const old=await getRecord(a.id);
  if((old?.version??0)!==expected)throw new StudioError(409,"Record changed. Refresh before submitting.");
  if(old&&!sameIdentity(old.applicant,a))throw new StudioError(409,"Identity conflict. Do not merge or issue access.");
  if((old?.history.length??0)>=500)throw new StudioError(409,"Audit limit reached. Broker review required.");
  if(action==="issue"&&(!verified||!a.license||!evidence.trim()||historicalStage!=="Records verified"))throw new StudioError(400,"Verify active DBPR affiliation, identity and underlying agreement records before issuing an invitation.");
  if(action==="record"&&historicalStage==="Records verified"&&!verified)throw new StudioError(400,"Verified records require explicit broker attestation.");
  const now=new Date().toISOString();
  const next:AccessRecord={version:expected+1,applicant:a,state:old?.state??"review",historicalStage,evidence,history:[...(old?.history??[]),{at:now,action,note,historicalStage,evidence}],generation:old?.generation??"",invite:old?.invite};
  // Record reconciliation is strictly non-authorizing and never changes access state.
  // Do not let a record-only edit modify an existing managed authorization's profile.
  if(old&&action==="record"&&old.state!=="review")next.applicant=old.applicant;
  let invitation:string|undefined;
  if(action==="issue"){
    // Environment-level administrative holds take precedence over this register.
    if(!readOfficeToken(issueOfficeToken(a,randomBytes(24).toString("hex"))))
      throw new StudioError(409,"An existing administrative hold prevents issuance for this identity.");
    invitation=randomBytes(32).toString("base64url");
    next.state="invited";next.generation=randomBytes(24).toString("hex");
    next.invite={digest:hash(invitation),expires:Date.now()+24*3600000};
  }else if(action==="suspend"||action==="revoke"){
    next.state=action==="suspend"?"suspended":"revoked";
    next.generation=randomBytes(24).toString("hex");delete next.invite;
  }
  await write(key(a.id),next,expected);
  return {record:next,invitation};
}

export async function redeemInvitation(id:string,invitation:string):Promise<string|null>{
  if(!validId(id)||!/^[A-Za-z0-9_-]{43}$/.test(invitation))return null;
  const rec=await getRecord(id);
  if(!rec||rec.state!=="invited"||!rec.invite||rec.invite.expires<=Date.now()||rec.invite.digest!==hash(invitation))return null;
  const next:AccessRecord={...rec,version:rec.version+1,state:"active",history:[...rec.history,{at:new Date().toISOString(),action:"redeem",note:"One-time invitation redeemed."}]};
  delete next.invite;
  // Generate before committing so a configuration error does not consume a link.
  const token=issueOfficeToken(rec.applicant,rec.generation);
  if(!readOfficeToken(token))return null;
  await write(key(id),next,rec.version);
  return token;
}
