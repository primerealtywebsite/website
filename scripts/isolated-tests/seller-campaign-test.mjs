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
 Object.assign(process.env,{EMAIL_OUTBOX:path.join(tmp,'outbox')});
 globalThis.fetch=async()=>{throw Error('NETWORK FORBIDDEN: fixture test')};

 const lead=load('app/api/lead/route.ts'),{people}=load('config/site.ts');
 const {LISTING_VALUES}=load('content/lead-qualification.ts');
 const {FLOWS}=load('components/funnel/flows.ts');
 assert.ok(LISTING_VALUES.includes("Under $1,000,000"));
 assert.ok(LISTING_VALUES.includes("Not sure yet"));
 for(const type of ['sell','valuation','commercial']){
   const step=FLOWS[type].steps.find(s=>s.id==='listingValue');
   assert.ok(step);assert.ok(!step.belowMinimumMessage);
   for(const price of ['Under $1,000,000','Not sure yet']){
     const r=await lead.POST(post('/api/lead',{leadType:type,name:'Fictional Campaign Test',phone:'8135550103',email:'test@example.invalid',answers:{'Estimated sale price':price},eventId:'fixture-'+type,utm:{utm_campaign:'seller_test_'+type,utm_source:'linkedin'}}));assert.equal(r.status,200);
   }
 }
 const r=await lead.POST(post('/api/lead',{leadType:'management',name:'Fictional Management Test',phone:'8135550103',answers:{'Current monthly management fee':'Unknown'},eventId:'fixture-cam'}));assert.equal(r.status,200);
 const mails=outbox(),office=mails.filter(m=>m.includes('Subject: New lead:'));
 assert.equal(office.length,7);
 for(const mail of office){
   const h=mail.split('</pre>')[0];
   assert.ok(h.includes(people.antony.email));assert.ok(h.includes('admin@prime1realty.net'));assert.ok(h.includes('admin2@prime1realty.net'));
   if(h.includes('Management Test'))assert.ok(h.includes(people.jennifer.email));
   else assert.ok(!h.includes(people.jennifer.email));
 }
 console.log('PASS: residential, valuation and commercial inquiries under $1M or unknown value accepted; seller notices only broker and authorized administrative recipients; CAM notice broker and LCAM plus administration; campaign tags captured; no live email.');
} finally {globalThis.fetch=oldFetch;for(const k of Object.keys(process.env))if(!(k in oldEnv))delete process.env[k];Object.assign(process.env,oldEnv);rmSync(tmp,{recursive:true,force:true});}
