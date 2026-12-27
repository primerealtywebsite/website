// Offline fixture regression test only; no actual agent identity, signatures, mail or production secrets.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createHash, randomBytes } from "node:crypto";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
const require=createRequire(import.meta.url), ts=require("typescript");
const root=process.cwd(), temp=mkdtempSync(path.join(tmpdir(),"prime1-ica-fixture-"));
const version="2026.12.27-R99", legacy="legacy-2026-12";
const doc="independent-contractor-agreement.pdf", handbook="independent-contractor-handbook.pdf";
const names=[doc,handbook,"onboarding-checklist.pdf","brokerage-procedures-support.pdf","agent-training-resources.pdf","transaction-submission-workflow.pdf","title-closing-companies.pdf","mortgage-financing.pdf","legal-resources.pdf","property-service-vendors.pdf","review/independent-contractor-agreement-review.pdf","review/independent-contractor-handbook-review.pdf","review/onboarding-checklist.pdf"];
const bytes=s=>Buffer.from("%PDF-1.4\nFictional test only "+s+"\n%%EOF\n");
const hash=b=>createHash("sha256").update(b).digest("hex");
function put(name,data){const f=path.join(temp,name);mkdirSync(path.dirname(f),{recursive:true});writeFileSync(f,data);}
const key=randomBytes(32).toString("base64");
const old=bytes("legacy"), newer=bytes("new"), hb=bytes("handbook"), unsignedHb=bytes("unsigned handbook review");
const script=path.join(root,"scripts/encrypt-agent-docs.mjs");
const env={...process.env,AGENT_DOCS_KEY:key};
try {
 put("onboarding-encrypted/legacy-sentinel.enc",Buffer.from("do-not-change"));
 for(const n of names)put("private/onboarding/versions/"+version+"/"+n,n===doc?newer:n==="review/independent-contractor-handbook-review.pdf"?unsignedHb:hb);
 let r=spawnSync(process.execPath,[script,version],{cwd:temp,env,encoding:"utf8"});
 assert.equal(r.status,0,r.stderr);const enc=path.join(temp,"onboarding-encrypted/versions",version,doc+".enc");assert.ok(existsSync(enc));
 const before=hash(readFileSync(enc));r=spawnSync(process.execPath,[script,version],{cwd:temp,env,encoding:"utf8"});assert.notEqual(r.status,0);assert.equal(hash(readFileSync(enc)),before);
 assert.equal(readFileSync(path.join(temp,"onboarding-encrypted/legacy-sentinel.enc"),"utf8"),"do-not-change");
 console.log("PASS append-only packaging, duplicate release refused, legacy archive untouched");
 // Load real TS server-side implementation in isolated fixture state, with future version registered
 // solely by the test loader to exercise migration. No new version is registered in release source.
 put("private/onboarding/"+doc,old);put("private/onboarding/"+handbook,hb);
 process.chdir(temp);process.env.AGENT_DOCS_KEY=key;process.env.RECRUITING_SECRET=randomBytes(32).toString("hex");delete process.env.VERCEL_ENV;
 const modules=new Map();
 function load(rel) {
  if(modules.has(rel))return modules.get(rel).exports;
  const mod={exports:{}};modules.set(rel,mod);
  let source=readFileSync(path.join(root,"src",rel),"utf8");
  if(rel==="lib/onboarding-docs.ts")source=source.replace("ACTIVE_PACKET_VERSION: string = LEGACY_PACKET_VERSION",'ACTIVE_PACKET_VERSION: string = "'+version+'"').replace("[LEGACY_PACKET_VERSION]);",'[LEGACY_PACKET_VERSION, "'+version+'"]);');
  const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
  const req=id=>id==="@/lib/recruiting/pipeline-store"?{replacementRequested:()=>false}:id==="server-only"?{}:id==="next/server"?{connection:async()=>{}}:id.startsWith("@/")?(id.endsWith(".json")?JSON.parse(readFileSync(path.join(root,"src",id.slice(2)),"utf8")):load(id.slice(2)+".ts")):require(id);
  Function("require","module","exports",js)(req,mod,mod.exports);return mod.exports;
 }
 const d=load("lib/onboarding-docs.ts"), t=load("lib/recruiting/token.ts"), api=load("app/api/agent-docs/route.ts");
 const a={id:"P1-TEST00",first:"Fictional",last:"Fixture",email:"sample@fictional.invalid",phone:"5550100",license:"TEST",licenseType:"Test",track:"residential"};
 const sig={at:"2026-12-27T00:00:00Z",name:"Fictional Fixture",packetVersion:version,docs:[{title:"Independent Contractor Agreement (broker-executed)",sha256:hash(newer)},{title:"Independent Contractor Policies & Procedures Handbook",sha256:hash(hb)}]};
 const fetchDoc=async(token,slug="independent-contractor-agreement",extra="")=>api.GET(new Request("https://www.prime1realty.net/api/agent-docs?f="+slug+"&t="+encodeURIComponent(token)+extra));
 const legacyToken=t.agentToken(a,"affiliated",{sig:{at:sig.at,name:sig.name}});
 const newToken=t.agentToken(a,"affiliated",{sig,packetVersion:version});
 let res=await fetchDoc(legacyToken);assert.equal(res.status,200);assert.equal(hash(Buffer.from(await res.arrayBuffer())),hash(old));
 res=await fetchDoc(newToken);assert.equal(res.status,200);assert.equal(hash(Buffer.from(await res.arrayBuffer())),hash(newer));
 res=await fetchDoc(legacyToken,"independent-contractor-agreement","&v="+version);assert.equal(hash(Buffer.from(await res.arrayBuffer())),hash(old));
 res=await fetchDoc(t.agentToken(a,"pending"));assert.equal(res.status,403);
 res=await fetchDoc(t.agentToken(a,"affiliated",{packetVersion:"../unknown"}));assert.equal(res.status,403);
 res=await fetchDoc(t.agentToken(a,"affiliated",{packetVersion:version,sig:{...sig,docs:[{title:sig.docs[0].title,sha256:hash(old)}]}}));assert.equal(res.status,409);
 // Public previews must never expose the signed master.
 res=await fetchDoc("", "review-handbook");assert.equal(res.status,200);
 assert.equal(hash(Buffer.from(await res.arrayBuffer())),hash(unsignedHb));
 res=await fetchDoc(newToken,"independent-contractor-handbook");assert.equal(res.status,200);
 assert.equal(hash(Buffer.from(await res.arrayBuffer())),hash(hb));
 assert.notEqual(hash(unsignedHb),hash(hb));
 assert.equal(d.packetVersionFor({}),legacy);
 assert.equal(d.packetVersionFor({packetVersion:version,sig:{...sig,packetVersion:legacy}}),null);
 console.log("PASS legacy signed URL stays on old bytes; new token serves new packet; query cannot override; pending/unknown denied; signed SHA mismatch refused");
} finally {process.chdir(root);rmSync(temp,{recursive:true,force:true});}
