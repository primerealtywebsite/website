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
 const proposal=load('app/api/proposal/route.ts'),lead=load('app/api/lead/route.ts'),{people}=load('config/site.ts');
 const sample={associationName:'Fictional Commercial Master Association',location:'Fictional Tampa Bay property',propertyType:'Commercial association',units:'150',budget:'$1,000,000 or more',arrangement:'Professionally managed (changing companies)',services:'Financial management and reporting',contactName:'Fictional Board Member',boardRole:'Board president',email:'board@example.invalid',phone:'8135550103'};
 const makeProposal=(extra={})=>{const fd=new FormData();for(const [k,v] of Object.entries({...sample,...extra}))fd.set(k,v);return new Request(origin+'/api/proposal',{method:'POST',body:fd})};
 for (const extra of [{},{monthlyManagementFee:'$7,500'},{monthlyManagementFee:'Unknown'}]) {
  const r=await proposal.POST(makeProposal(extra));assert.equal(r.status,200);assert.equal((await r.json()).ok,true);
 }
 const r=await lead.POST(post('/api/lead',{leadType:'management',name:'Fictional Board Member',phone:'8135550103',email:'board@example.invalid',answers:{'Property type':'Commercial owners association'},eventId:'fixture'}));assert.equal(r.status,200);
 const mails=outbox(),office=mails.filter(s=>s.includes('Association management proposal request'));assert.equal(office.length,3);assert.ok(office.every(s=>s.includes(people.antony.email)&&s.includes(people.jennifer.email)));assert.ok(!mails.filter(s=>s.includes('Subject: Prime 1 Property Management:')).some(s=>s.includes('$10,000')));
 console.log('PASS: CAM proposal requests with no fee, an existing fee or unknown fee; general management intake works; broker and LCAM notified; no live email or vendor call.');
} finally {globalThis.fetch=oldFetch;for(const k of Object.keys(process.env))if(!(k in oldEnv))delete process.env[k];Object.assign(process.env,oldEnv);rmSync(tmp,{recursive:true,force:true});}
