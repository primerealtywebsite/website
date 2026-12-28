import "server-only";
import {createHmac,randomBytes} from "node:crypto";
import {cookies} from "next/headers";
import {people,realEstateAdvisors,site} from "@/config/site";
import {readOfficeAgent} from "@/lib/advisor-access/store";
import {ensureEnabled,studioMode,isStaging,read,write,hash,equal,StudioError} from "./store";
import type {Profile} from "./schema";
import {commercialWorkspaceAllowed} from "@/lib/commercial-workspace/access";
const broker=people.antony,brokerEmail=broker.email, id="broker_challenge";
const secret=()=>{const s=process.env.LISTING_STUDIO_KEY;if(!s||s.length<32)throw new StudioError(503,"Secure authentication not configured.");return s}
const sign=(s:string)=>createHmac("sha256",secret()).update("listing-broker-v1:"+s).digest("base64url");
const session=(at:number)=>{const p=Buffer.from(JSON.stringify({email:brokerEmail,exp:at+8*3600000})).toString("base64url");return p+"."+sign(p)};
function brokerSession(t:string){try{const [p,s,...extra]=t.split(".");if(extra.length||!p||!s||!equal(sign(p),s))return false;const d=JSON.parse(Buffer.from(p,"base64url").toString());return d.email===brokerEmail&&d.exp>Date.now()}catch{return false}}
export async function brokerAuthenticated():Promise<boolean>{
 if(studioMode()==="disabled")return false;
 const jar=await cookies();
 return brokerSession(jar.get("p1_listing_broker")?.value||"");
}
export async function actor(kind:"residential"|"commercial"="residential"):Promise<Profile|null>{ensureEnabled();const jar=await cookies();if(brokerSession(jar.get("p1_listing_broker")?.value||""))return {id:"broker",name:broker.name,email:brokerEmail,phone:site.phone.display,license:"Broker of Record",photo:broker.image,bio:broker.bio[0],role:"broker"};
 const t=await readOfficeAgent(jar.get("p1_vo")?.value);if(!t)return null;
 if(kind==="commercial"?!(process.env.COMMERCIAL_STUDIO_ACTIVATED==="true"&&commercialWorkspaceAllowed(t)):t.a.track==="commercial")return null;
 const p=studioMode()==="blob-preview"?undefined:realEstateAdvisors.find(x=>x.email.toLowerCase()===t.a.email.toLowerCase());
 if(p)return {id:t.a.id,name:p.name,email:p.email,phone:p.phone.display,license:t.a.license,photo:p.image,bio:p.bio[0],role:"advisor"};
 if(isStaging()&&t.a.email==="sample@fictional.invalid")return {id:t.a.id,name:"Sample Real Estate Advisor",email:"sample@fictional.invalid",phone:"(305) 555 0100",license:"Fictional staging profile",photo:null,bio:"Illustrative profile for review only. Broker oversight and direct seller representation.",role:"advisor"};
 return null;
}
type Challenge={version:number;digest:string;created:number;expires:number;attempts:number;consumed:boolean};
export async function requestBrokerCode(){ensureEnabled();const old=await read<Challenge>(id),now=Date.now();if(old&&now-old.created<60_000)return;const code=randomBytes(12).toString("hex").toUpperCase();const next={version:(old?.version??0)+1,digest:sign(code),created:now,expires:now+15*60_000,attempts:0,consumed:false};await write(id,next,old?.version??0);
 if(studioMode()==="local"){const {mkdir,writeFile}=await import("node:fs/promises");const dir=process.env.LISTING_STUDIO_TEST_OUTBOX;if(!dir)throw new StudioError(503,"Staging outbox not configured.");await mkdir(dir,{recursive:true,mode:0o700});await writeFile(dir+"/broker-code.txt",code,{mode:0o600});return}
 // Authentication credentials go exclusively to Antony, never to office CC/BCC/fallback.
 const res=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:process.env.RECRUITING_EMAIL_FROM||"Prime 1 Realty <recruiting@updates.prime1realty.net>",to:[brokerEmail],subject:studioMode()==="blob-preview"?"STAGING: Prime 1 Listing Studio access code":"Prime 1 Listing Studio access code",text:"Your one-time broker access code: "+code+". Expires in 15 minutes. Never share it."}),signal:AbortSignal.timeout(15000)});if(!res.ok)throw new StudioError(503,"Broker code delivery unavailable. Contact the office.")
}
export async function verifyBrokerCode(code:string){ensureEnabled();const c=await read<Challenge>(id),now=Date.now();if(!c||c.expires<now||c.consumed||c.attempts>=5)throw new StudioError(401,"Code expired or invalid. Request a new code.");const valid=equal(sign(code.trim().toUpperCase()),c.digest);await write(id,{...c,version:c.version+1,attempts:c.attempts+1,consumed:valid},c.version);if(!valid)throw new StudioError(401,"Code expired or invalid.");return session(now)}
export const ownerPrefix=(p:Profile)=>"l_"+hash(p.id+"|"+p.email.toLowerCase()).slice(0,28)+"_";
