// Isolated real-module integration: no external email, vendor calls, signatures or charged payments.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
const require=createRequire(import.meta.url),ts=require('typescript');
const root=process.cwd(),tmp=mkdtempSync(path.join(tmpdir(),'p1-vo-isolated-'));
const origin='https://example.invalid';
const oldEnv={...process.env}; const oldFetch=globalThis.fetch; let jar={};
const cookieJar={get:n=>jar[n]?{value:jar[n]}:undefined};
const modules=new Map();
function load(rel){
 if(modules.has(rel))return modules.get(rel).exports;
 const mod={exports:{}};modules.set(rel,mod);
 let source=readFileSync(path.join(root,'src',rel),'utf8');
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 function resolve(id){
  if(id==='server-only')return {};
  if(id==='node:fs/promises')return {...require(id),readFile:async f=>{if(String(f).includes('/private/onboarding/'))return Buffer.from('%PDF-legacy-fixture');throw Error('unexpected file read')}};
  if(id==='next/headers')return {cookies:async()=>cookieJar};
  if(id==='next/server')return {...require('next/server'),connection:async()=>{}};
  if(id==='@/lib/meta-capi')return {requestContext:()=>({ip:'192.0.2.1'}),sendCapiEvent:async()=>null};
  if(id==='@vercel/blob')return {get:()=>{throw Error('unexpected blob request')},put:()=>{throw Error('unexpected blob write')},list:()=>{throw Error('unexpected blob list')}};
  if(id.startsWith('@/'))return id.endsWith('.json')?JSON.parse(readFileSync(path.join(root,'src',id.slice(2)),'utf8')):load(id.slice(2)+'.ts');
  if(id.startsWith('.'))return load(path.normalize(path.join(path.dirname(rel),id))+'.ts');
  return require(id);
 }
 Function('require','module','exports',js)(resolve,mod,mod.exports);return mod.exports;
}
const post=(url,data)=>new Request(origin+url,{method:'POST',headers:{'content-type':'application/json','origin':origin},body:JSON.stringify(data)});
const get=(url)=>new Request(origin+url);
const outbox=()=>readdirSync(path.join(tmp,'outbox')).map(n=>readFileSync(path.join(tmp,'outbox',n),'utf8'));
const htmlLinks=(body,route)=>[...body.matchAll(/href="([^"]+)"/g)].map(m=>m[1].replace(/&amp;/g,'&')).filter(u=>u.includes(route));
const findToken=(route,match)=>{const matches=outbox().filter(match).flatMap(b=>htmlLinks(b,route));assert.ok(matches.length,route);return new URL(matches.at(-1)).searchParams.get('t')};


try {
 for(const k of Object.keys(process.env))if(/^(VERCEL|STRIPE|RESEND|RECRUITING|LISTING_STUDIO|GOOGLE_SHEETS|LEAD_|PAYMENT_|ONBOARDING_PAYMENT|AGENT_DOCS|EMAIL_OUTBOX)/.test(k))delete process.env[k];
 Object.assign(process.env,{EMAIL_OUTBOX:path.join(tmp,'outbox'),RECRUITING_SECRET:randomBytes(32).toString('hex')});
 globalThis.fetch=async()=>{throw Error('NETWORK FORBIDDEN: fixture test')};
 const docs=load('lib/onboarding-docs.ts'),tokens=load('lib/recruiting/token.ts'),agentDocs=load('app/api/agent-docs/route.ts'),decision=load('app/api/join/decision/route.ts'),sign=load('app/api/onboarding/sign/route.ts'),join=load('app/api/join/route.ts'),steps=load('lib/recruiting/steps.ts');
 const a={id:'P1-FIXTURE',first:'Fictional',last:'Applicant',email:'fixture@example.invalid',phone:'8135550104',license:'SL0000000',licenseType:'Sales Associate (SL)',track:'residential'};
 assert.equal(docs.documentReleaseHold(),true);assert.equal(docs.signingOpen(),false);assert.deepEqual(docs.reviewDocs(),[]);
 for(const slug of ['review-independent-contractor-agreement','review-onboarding-checklist','review-handbook'])assert.equal((await agentDocs.GET(get('/api/agent-docs?f='+slug))).status,403);
 const packet='/api/agent-docs?f=independent-contractor-agreement&t=';
 for(const stage of ['pending','approved'])assert.equal((await agentDocs.GET(get(packet+encodeURIComponent(tokens.agentToken(a,stage))))).status,403);
 for(const stage of ['signed','paid','affiliated']){const res=await agentDocs.GET(get(packet+encodeURIComponent(tokens.agentToken(a,stage))));assert.equal(res.status,200);assert.equal(await res.text(),'%PDF-legacy-fixture');}
 const approve=await decision.POST(post('/api/join/decision',{t:tokens.brokerToken(a,[]),decision:'approve',dbpr:'Current, Active',disciplineReviewed:true}));assert.equal(approve.status,409);
 const signing=await sign.POST(post('/api/onboarding/sign',{t:tokens.agentToken(a,'approved'),name:'Fictional Applicant',initials:'FA',acks:steps.HANDBOOK_ACKS.map(()=> 'FA'),consent:true,reviewed:true}));assert.equal(signing.status,503);
 const submit=await join.POST(post('/api/join',{stage:'submit',application:{firstName:a.first,lastName:a.last,email:a.email,phone:a.phone,licenseStatus:'Active',licenseType:a.licenseType,licenseNumber:a.license,currentBrokerage:'Fictional Realty',focus:'Residential',affiliationDate:'2027-01',markets:'Tampa Bay',association:'STAR',discipline:'No',heardFrom:'Facebook',reviewedMaterials:true,consent:true},eventId:'fixture',utm:{utm_source:'facebook',utm_campaign:'tampa_agent_recruitment'}}));assert.equal(submit.status,200);assert.equal((await submit.json()).ok,true);
 const mail=outbox();assert.equal(mail.filter(m=>m.includes('application received')).length,1);assert.ok(mail.some(m=>m.includes('Pending broker review')));assert.ok(mail.every(m=>!m.includes('review-independent-contractor-agreement')));console.log('PASS: existing signed/paid/affiliated access preserved; legacy public review and new approval/signature blocked; real application route accepts fixture with accurate confirmation, no live notifications or charges.');
} finally {globalThis.fetch=oldFetch;for(const k of Object.keys(process.env))if(!(k in oldEnv))delete process.env[k];Object.assign(process.env,oldEnv);rmSync(tmp,{recursive:true,force:true});}
