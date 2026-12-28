// Isolated real-module integration: no external email, vendor calls, signatures or charged payments.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {randomBytes,createHmac} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
const require=createRequire(import.meta.url),ts=require('typescript');
const root=process.cwd(),tmp=mkdtempSync(path.join(tmpdir(),'p1-vo-isolated-'));
const origin='https://example.invalid', version=process.env.TEST_PACKET_VERSION??'2026.12.27-R2';
assert.ok(['2026.12.27-R2','2026.12.27-R2.1','2026.12.27-R3'].includes(version));
const oldEnv={...process.env}; const oldFetch=globalThis.fetch; let jar={};
const cookieJar={get:n=>jar[n]?{value:jar[n]}:undefined};
const modules=new Map();
function load(rel){
 if(modules.has(rel))return modules.get(rel).exports;
 const mod={exports:{}};modules.set(rel,mod);
 let source=readFileSync(path.join(root,'src',rel),'utf8');
 // Register fake candidate ONLY IN TEST MODULE MEMORY. The release source is still pinned to legacy.
 if(rel==='lib/onboarding-docs.ts')source=source.replace(/ACTIVE_PACKET_VERSION: string = [^;]+;/,'ACTIVE_PACKET_VERSION: string = "'+version+'";').replace('[LEGACY_PACKET_VERSION, R3_PACKET_VERSION]);','[LEGACY_PACKET_VERSION, R3_PACKET_VERSION, "'+version+'"]);');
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
try{
 for(const k of Object.keys(process.env))if(/^(VERCEL|STRIPE|RESEND|RECRUITING|LISTING_STUDIO|GOOGLE_SHEETS|LEAD_|PAYMENT_|ONBOARDING_PAYMENT|AGENT_DOCS|EMAIL_OUTBOX|REVOKED_APPLICANTS)/.test(k))delete process.env[k];
 Object.assign(process.env,{PAYMENT_SANDBOX:"1",RECRUITING_SECRET:randomBytes(32).toString('hex'),RECRUITING_PIPELINE_MODE:'local',RECRUITING_PIPELINE_LOCAL_DIR:path.join(tmp,'ledger'),RECRUITING_PIPELINE_KEY:randomBytes(32).toString('hex'),EMAIL_OUTBOX:path.join(tmp,'outbox'),LISTING_STUDIO_MODE:'local',LISTING_STUDIO_LOCAL_DIR:path.join(tmp,'studio'),LISTING_STUDIO_TEST_OUTBOX:path.join(tmp,'broker-code'),LISTING_STUDIO_KEY:randomBytes(32).toString('hex')});
 globalThis.fetch=async()=>{throw Error('NETWORK FORBIDDEN: fixture test')};
 process.chdir(tmp);
 const d=load('lib/onboarding-docs.ts'),t=load('lib/recruiting/token.ts'),steps=load('lib/recruiting/steps.ts'),w=load('lib/recruiting/workflow.ts'),auth=load('lib/listing-studio/auth.ts'),store=load('lib/recruiting/pipeline-store.ts');
 const routes={decision:load('app/api/join/decision/route.ts'),sign:load('app/api/onboarding/sign/route.ts'),pay:load('app/api/onboarding/pay/route.ts'),affiliate:load('app/api/onboarding/affiliate/route.ts'),docs:load('app/api/agent-docs/route.ts'),vo:load('app/api/virtual-office/route.ts'),receipt:load('app/api/virtual-office/signature-record/route.ts')};
 const files=d.PACKET_DOCS.map(x=>x.slug+'.pdf').concat(d.REVIEW_DOCS.map(x=>x.file),["review/independent-contractor-handbook-review.pdf"]);
 for(const f of files){const name=path.join(tmp,'private/onboarding/versions',version,f);mkdirSync(path.dirname(name),{recursive:true});writeFileSync(name,Buffer.from('%PDF-1.4\nFictional shared fixture '+f+'\n%%EOF\n'));}
 const a={id:'P1-TEST01',first:'Fictional',last:'Residential',email:'sample.a@example.invalid',phone:'5550100',license:'FIXTURE',licenseType:'Test',track:'residential'};
 const b={...a,id:'P1-TEST02',last:'Commercial',email:'sample.b@example.invalid',track:'commercial'};
 const pending=t.agentToken(a,'pending'); const bro=t.brokerToken(a,[]);
 const req={t:bro,decision:'approve',dbpr:'Current, Active',disciplineReviewed:true,note:''};
 assert.equal((await routes.decision.POST(post('/api/join/decision',req))).status,403);
 jar.p1_vo=t.agentToken(b,'affiliated');assert.equal((await routes.decision.POST(post('/api/join/decision',req))).status,403);
 assert.equal((await routes.docs.GET(get('/api/agent-docs?f=independent-contractor-agreement&t='+encodeURIComponent(pending)))).status,403);
 await auth.requestBrokerCode();const code=readFileSync(path.join(tmp,'broker-code/broker-code.txt'),'utf8');jar.p1_listing_broker=await auth.verifyBrokerCode(code);assert.equal(await auth.brokerAuthenticated(),true);
 mkdirSync(path.join(tmp,"outbox"),{recursive:true});const mailBefore=outbox().length;
 for (const dbpr of ['','Inactive','Delinquent / null and void','Not found / number could not be verified','DBPR unavailable / verification pending','Active with restrictions or discipline']) {
   assert.equal((await routes.decision.POST(post('/api/join/decision',{...req,dbpr}))).status,400);
 }
 assert.equal((await routes.decision.POST(post('/api/join/decision',{...req,disciplineReviewed:false}))).status,400);
 assert.equal(outbox().length,mailBefore);
 assert.equal((await store.readPipeline()).some(x=>x.id===a.id&&x.status==='Approved - awaiting signature'),false);
 assert.equal((await routes.pay.POST(post('/api/onboarding/pay',{t:pending,simulate:'success'}))).status,403);
 console.log('PASS failed/unavailable DBPR verification and incomplete broker review cannot authorize onboarding or payment');
 assert.equal((await routes.decision.POST(post('/api/join/decision',req))).status,200);
 const audit=(await store.readPipeline()).find(x=>x.id===a.id);
 assert.equal(audit.detail.verificationSource,'https://www.myfloridalicense.com/portalsearches/VerifyLicensee');
 assert.equal(audit.detail.dbpr,'Current, Active');assert.equal(audit.detail.disciplineReviewed,'Yes');
 assert.equal(load('lib/recruiting/workflow.ts').dbprLink(),audit.detail.verificationSource);
 const approved=findToken('/join/onboarding?',s=>s.includes('application approved')&&s.includes(a.email));
 assert.equal((await routes.pay.POST(post('/api/onboarding/pay',{t:approved,simulate:'success'}))).status,403);
 const hashes=await steps.signHashes(version), digest=steps.signingDigest(hashes), acks=steps.handbookAcksFor(version);
 assert.equal(acks.length,6);assert.deepEqual(acks,steps.handbookAcksFor('2026.12.27-R2'));assert.equal(steps.handbookAcksFor(d.LEGACY_PACKET_VERSION).length,7);const body={t:approved,name:'Fictional Residential',initials:'FR',acks,consent:true,reviewed:true,packetVersion:version,reviewedDigest:digest};
 assert.equal((await routes.sign.POST(post('/api/onboarding/sign',{...body,t:pending}))).status,403);
 assert.equal((await routes.sign.POST(post('/api/onboarding/sign',{...body,acks:steps.HANDBOOK_ACKS}))).status,409);
 assert.equal((await routes.sign.POST(post('/api/onboarding/sign',{...body,reviewedDigest:'0'.repeat(64)}))).status,409);
 // A current approval requires a durable decision; a later decision invalidates previous links.
 const c={...a,id:'P1-TEST03',last:'Revoked',email:'sample.c@example.invalid'};
 const cReq={...req,t:t.brokerToken(c,[])};
 const beforeMode=process.env.RECRUITING_PIPELINE_MODE;
 process.env.RECRUITING_PIPELINE_MODE='disabled';
 const noApprovalMail=outbox().length;
 assert.equal((await routes.decision.POST(post('/api/join/decision',cReq))).status,503);
 assert.equal(outbox().length,noApprovalMail);
 process.env.RECRUITING_PIPELINE_MODE=beforeMode;
 assert.equal((await routes.decision.POST(post('/api/join/decision',cReq))).status,200);
 const cApproved=findToken('/join/onboarding?',s=>s.includes('application approved')&&s.includes(c.email));
 const cBody={...body,t:cApproved,name:'Fictional Revoked',initials:'FR'};
 const fabricatedSigned=t.agentToken(c,'signed',{approvalId:t.readAgent(cApproved,['approved']).approvalId,packetVersion:version,sig:{at:new Date().toISOString(),name:'Fictional Revoked',docs:hashes,packetVersion:version}});
 assert.equal((await routes.pay.POST(post('/api/onboarding/pay',{t:fabricatedSigned,simulate:'success'}))).status,409);
 assert.equal((await routes.decision.POST(post('/api/join/decision',{t:cReq.t,decision:'info',note:'Please provide current records'}))).status,200);
 assert.equal((await routes.sign.POST(post('/api/onboarding/sign',cBody))).status,409);
 assert.equal((await routes.decision.POST(post('/api/join/decision',cReq))).status,200);
 const cCurrent=findToken('/join/onboarding?',s=>s.includes('application approved')&&s.includes(c.email)&&!s.includes(cApproved));
 assert.equal((await routes.sign.POST(post('/api/onboarding/sign',cBody))).status,409);
 const cSignedResult=await routes.sign.POST(post('/api/onboarding/sign',{...cBody,t:cCurrent}));assert.equal(cSignedResult.status,200);
 const cSigned=(await cSignedResult.json()).t;
 assert.equal((await routes.decision.POST(post('/api/join/decision',{t:cReq.t,decision:'decline'}))).status,200);
 assert.equal((await routes.pay.POST(post('/api/onboarding/pay',{t:cSigned,simulate:'success'}))).status,409);
 console.log('PASS unavailable approval ledger, fabricated signed link, replaced approval, and later broker decision fail closed');
 const signedRes=await routes.sign.POST(post('/api/onboarding/sign',body));assert.equal(signedRes.status,200);const signed=(await signedRes.json()).t;
 // Test real-mode guard even with stale token and configured dummy provider key. No network is allowed.
 process.env.STRIPE_SECRET_KEY='never-a-live-secret';process.env.ONBOARDING_PAYMENT_URL='https://example.invalid/checkout';
 assert.equal(steps.paymentLinkUrl(),'');assert.equal(steps.paymentMode(),'review');
 assert.equal((await routes.pay.POST(post('/api/onboarding/pay',{t:signed}))).status,409);
 delete process.env.STRIPE_SECRET_KEY;delete process.env.ONBOARDING_PAYMENT_URL;
 assert.equal((await routes.pay.POST(post('/api/onboarding/pay',{t:pending,simulate:'success'}))).status,403);
 const payRace=await Promise.all([routes.pay.POST(post('/api/onboarding/pay',{t:signed,simulate:'success'})),routes.pay.POST(post('/api/onboarding/pay',{t:signed,simulate:'success'}))]);
 assert.deepEqual(payRace.map(r=>r.status).sort(),[200,409]);const paid=(await payRace.find(r=>r.status===200).json()).t;
 assert.equal((await store.readPipeline()).find(x=>x.id===a.id).history.filter(x=>x.status==='Paid - license transfer in progress').length,1);
 assert.equal((await routes.pay.POST(post('/api/onboarding/pay',{t:signed,simulate:'success'}))).status,409);
 const affBro=t.brokerToken(a,[],{act:'affiliate',ref:t.readAgent(paid,['paid'])});
 delete jar.p1_listing_broker;
 assert.equal((await routes.affiliate.POST(post('/api/onboarding/affiliate',{t:affBro,confirm:true}))).status,403);
 // Reuse fixture broker session without requiring a second test code.
 jar.p1_listing_broker=undefined; // get existing code via direct isolated login session held by test
 // Recreate a broker session in fresh temporary challenge store.
 process.env.LISTING_STUDIO_LOCAL_DIR=path.join(tmp,'studio2');await auth.requestBrokerCode();jar.p1_listing_broker=await auth.verifyBrokerCode(readFileSync(path.join(tmp,'broker-code/broker-code.txt'),'utf8'));
 const verifiedPaid=t.readAgent(paid,['paid']);
 const falsePaid={...verifiedPaid,pay:{...verifiedPaid.pay,ref:'WRONG-RECEIPT'}};
 const falseBro=t.brokerToken(a,[],{act:'affiliate',ref:falsePaid});
 assert.equal((await routes.affiliate.POST(post('/api/onboarding/affiliate',{t:falseBro,confirm:true}))).status,409);
 const affRace=await Promise.all([routes.affiliate.POST(post('/api/onboarding/affiliate',{t:affBro,confirm:true})),routes.affiliate.POST(post('/api/onboarding/affiliate',{t:affBro,confirm:true}))]);
 assert.deepEqual(affRace.map(r=>r.status).sort(),[200,409]);
 assert.equal((await store.readPipeline()).find(x=>x.id===a.id).history.filter(x=>x.status==='Affiliated - Virtual Office active').length,1);
 console.log('PASS concurrent payment and affiliation transitions create exactly one durable record; mismatched payment receipt denied');
 const aff=findToken('/api/virtual-office?',s=>s.includes('Welcome to Prime 1 Realty: your Virtual Office is active')&&s.includes(a.email));
 const affB=t.agentToken(b,'affiliated',{packetVersion:version,sig:{at:new Date().toISOString(),name:'Fictional Commercial',packetVersion:version,docs:hashes},aff:{at:new Date().toISOString()}});
 assert.ok((await routes.vo.GET(get('/api/virtual-office?t='+encodeURIComponent(aff)))).headers.get('set-cookie')?.includes('HttpOnly'));
 jar={p1_vo:aff};let res=await routes.receipt.GET(get('/api/virtual-office/signature-record'));assert.equal(res.status,200);let receipt=await res.json();assert.equal(receipt.record,a.id);assert.equal(receipt.name,'Fictional Residential');assert.ok(!('payment' in receipt));assert.equal((await routes.receipt.GET(get('/api/virtual-office/signature-record?id='+b.id))).status,400);
 assert.equal((await routes.docs.GET(get('/api/agent-docs?f=independent-contractor-agreement&office=1&t='+encodeURIComponent(affB)))).status,200);
 assert.ok(d.officeDocumentLinks('',aff).every(x=>!x.url.includes('t=')||x.url.includes('current=1'))); // no t=<credential> links
 jar={p1_vo:affB};receipt=await (await routes.receipt.GET(get('/api/virtual-office/signature-record'))).json();assert.equal(receipt.record,b.id);assert.equal(receipt.name,'Fictional Commercial');
 jar={};assert.equal((await routes.receipt.GET(get('/api/virtual-office/signature-record'))).status,403);assert.equal((await routes.docs.GET(get('/api/agent-docs?f=onboarding-checklist&office=1&current=1'))).status,403);
 assert.equal((await routes.docs.GET(get('/api/agent-docs?f=private-team-agreement&t='+encodeURIComponent(aff)))).status,404);
 assert.ok((await store.readPipeline()).some(x=>x.id===a.id&&x.status==='Affiliated - Virtual Office active'));
 console.log('PASS fictional broker approval → exact six acknowledgments → sandbox payment → duplicate replay denied → broker affiliation → personal workspace; unauthorized actions denied.');
 // Every privileged mail contains no administrative CC/BCC; admin still receives status mail.
 const meta=load('app/api/meta-event/route.ts');
 assert.equal((await meta.POST(post('/api/meta-event',{event:'Contact',eventId:'fictional',url:origin+'/join/onboarding?t=fixture'}))).status,403);
 const pp=load('lib/private-pages.ts');
 assert.equal(pp.privateHref('/virtual-office'),true);assert.equal(pp.privateHref('/join/status?t=fixture'),true);assert.equal(pp.privateHref('/join'),false);assert.equal(pp.privateHref('/sell-your-home'),false);
 const emails=outbox();
 let sensitive=0,status=0;
 for(const mail of emails){
   const head=mail.split('</pre>')[0];
   const credential=/href="[^"]*[?&](?:amp;)?t=/.test(mail);
   const signature=/Private signature evidence:/.test(head);
   if(credential||signature){sensitive++;assert.ok(!/^(?:Cc|Bcc):.*admin/m.test(head),head.split('Subject:')[0]);assert.ok(!/^To:.*admin/m.test(head));}
   if(/^To:.*admin/m.test(head)){status++;assert.ok(!credential);assert.ok(!mail.includes('SANDBOX-'));}
 }
 assert.ok(sensitive>=5&&status>=3);
 console.log('PASS private credential/signature emails contain no admin copies; admin gets status-only notices. All emails written to local outbox.');

 // Full integrated route flow, using the real Stripe transport and deterministic provider responses.
 // This fixture never has a live credential and fetch is limited to this in-process test double.
 Object.assign(process.env,{FUTURE_BILLING_TEST:'1',PRIME1_STRIPE_SANDBOX_KEY:'rk_test_fictional_fixture_only',PRIME1_BILLING_ORIGIN:origin,PRIME1_BILLING_ACCOUNT:'acct_fixture',PRIME1_BILLING_ONBOARDING_PRICE:'price_onboarding',PRIME1_BILLING_MONTHLY_PRICE:'price_monthly',PRIME1_BILLING_PAYMENT_CONFIG:'pmc_fixture',PRIME1_BILLING_WEBHOOK_SECRET:'whsec_fictional_fixture',LISTING_STUDIO_LOCAL_DIR:path.join(tmp,'studio3')});
 const customers=new Map(),sessions=new Map(),idempotent=new Map(),subs=new Map(),invoices=new Map();
 const price=(id,recurring)=>({object:'price',id,active:true,livemode:false,currency:'usd',unit_amount:recurring?5900:14900,billing_scheme:'per_unit',type:recurring?'recurring':'one_time',recurring:recurring?{interval:'month',interval_count:1,usage_type:'licensed'}:null});
 const pm={available:true,display_preference:{value:'on'}};
 const fixtures={account:{object:'account',id:'acct_fixture'},'prices/price_onboarding':price('price_onboarding',false),'prices/price_monthly':price('price_monthly',true),'payment_method_configurations/pmc_fixture':{object:'payment_method_configuration',id:'pmc_fixture',active:true,is_default:false,livemode:false,card:pm,us_bank_account:pm}};
 globalThis.fetch=async(url,init)=>{
  const u=new URL(url);assert.equal(u.origin,'https://api.stripe.com');assert.ok(u.pathname.startsWith('/v1/'));
  const route=u.pathname.slice(4);assert.equal(init.headers.Authorization,'Bearer rk_test_fictional_fixture_only');
  let obj=fixtures[route];
  if(init.method==='POST'){
   const idem=init.headers['Idempotency-Key'];assert.ok(idem);obj=idempotent.get(idem);
   if(!obj){
    const fields=new URLSearchParams(init.body),md=Object.fromEntries([...fields].filter(([k])=>k.startsWith('metadata[')).map(([k,v])=>[k.slice(9,-1),v]));
    if(route==='customers'){
     obj={object:'customer',id:'cus_Test'+(customers.size+1),livemode:false,email:fields.get('email'),metadata:md};customers.set(obj.id,obj);
    }else if(route==='checkout/sessions'){
     assert.ok(customers.has(fields.get('customer')));
     assert.equal(fields.get('payment_method_configuration'),'pmc_fixture');
     assert.equal(fields.get('success_url'),origin+'/api/onboarding/billing-return?checkout=returned');
     const amount=fields.get('line_items[0][price]')==='price_onboarding'?14900:5900;
     const id='cs_test_integrated'+(sessions.size+1);
     obj={object:'checkout.session',id,livemode:false,mode:fields.get('mode'),customer:fields.get('customer'),client_reference_id:fields.get('client_reference_id'),metadata:md,status:'open',payment_status:'unpaid',currency:'usd',amount_total:amount,amount_subtotal:amount,url:'https://checkout.stripe.com/c/pay/'+id};
     sessions.set(id,obj);
    }else throw Error('Unexpected provider POST '+route);
    idempotent.set(idem,obj);
   }
  }else if(route.startsWith('checkout/sessions/'))obj=sessions.get(route.split('/').at(-1));
  else if(route.startsWith('subscriptions/'))obj=subs.get(route.split('/').at(-1));
  else if(route.startsWith('invoices/'))obj=invoices.get(route.split('/').at(-1));
  assert.ok(obj,'unexpected provider request '+route);
  return new Response(JSON.stringify(obj),{status:200});
 };
 routes.monthly=load('app/api/onboarding/monthly/route.ts');routes.callback=load('app/api/onboarding/billing-return/route.ts');routes.webhook=load('app/api/onboarding/billing-webhook/route.ts');
 assert.equal(steps.paymentMode(),'stripe');
 await auth.requestBrokerCode();jar={p1_listing_broker:await auth.verifyBrokerCode(readFileSync(path.join(tmp,'broker-code/broker-code.txt'),'utf8'))};
 const dnew={...a,id:'P1-TEST04',email:'new.fixture@example.invalid',last:'Integrated',license:'SL1234567'};
 await store.appendPipelineEvent({id:dnew.id,email:dnew.email,name:'Fictional Integrated',status:'Pending broker review',detail:{license:dnew.license}});
 const newReq={...req,t:t.brokerToken(dnew,[]),newBillingEnrollment:true};
 assert.equal((await routes.decision.POST(post('/api/join/decision',{...newReq,newBillingEnrollment:false}))).status,400);
 assert.equal((await routes.decision.POST(post('/api/join/decision',{...req,newBillingEnrollment:true}))).status,409); // prior paid applicant
 assert.equal(customers.size,0);
 assert.equal((await routes.decision.POST(post('/api/join/decision',newReq))).status,200);
 const newApproval=findToken('/join/onboarding?',s=>s.includes('application approved')&&s.includes(dnew.email));
 assert.equal((await routes.pay.POST(post('/api/onboarding/pay',{t:newApproval}))).status,403);
 const newSign=await routes.sign.POST(post('/api/onboarding/sign',{...body,t:newApproval,name:'Fictional Integrated'}));assert.equal(newSign.status,200);
 const newSigned=(await newSign.json()).t;
 assert.equal(customers.size,0);
 assert.equal((await routes.monthly.POST(post('/api/onboarding/monthly',{t:newSigned,consent:true}))).status,403);
 const newPay=await routes.pay.POST(post('/api/onboarding/pay',{t:newSigned}));assert.equal(newPay.status,200);assert.ok((await newPay.json()).url.includes('checkout.stripe.com'));
 const newPay2=await routes.pay.POST(post('/api/onboarding/pay',{t:newSigned}));assert.equal(newPay2.status,200);
 assert.equal(customers.size,1);assert.equal(sessions.size,1);
 assert.ok(newPay.headers.get('set-cookie').includes('HttpOnly'));assert.ok(newPay.headers.get('set-cookie').includes('Secure'));
 const one=[...sessions.values()][0];assert.equal(one.amount_total,14900);
 one.status='complete';const pendingResult=await routes.pay.POST(post('/api/onboarding/pay',{t:newSigned,poll:true}));assert.equal((await pendingResult.json()).pending,true);
 assert.equal((await store.readPipeline()).find(x=>x.id===dnew.id).status,'Signed - awaiting payment');
 const webhookReq=(type,session,invalid=false)=>{const raw=JSON.stringify({object:'event',id:'evt_fixture',livemode:false,type,data:{object:session}});const stamp=Math.floor(Date.now()/1000);const sig=createHmac('sha256',process.env.PRIME1_BILLING_WEBHOOK_SECRET).update(stamp+'.'+raw).digest('hex');return new Request(origin+'/api/onboarding/billing-webhook',{method:'POST',headers:{'stripe-signature':'t='+stamp+',v1='+(invalid?'0'.repeat(64):sig)},body:raw})};
 assert.equal((await routes.webhook.POST(webhookReq('checkout.session.completed',one,true))).status,400);
 assert.equal((await (await routes.webhook.POST(webhookReq('checkout.session.completed',one))).json()).action,'wait');
 one.payment_status='paid';one.payment_intent='pi_integrated';
 assert.equal((await (await routes.webhook.POST(webhookReq('checkout.session.async_payment_succeeded',one))).json()).action,'complete');
 assert.equal((await (await routes.webhook.POST(webhookReq('checkout.session.async_payment_succeeded',one))).json()).action,'complete');
 assert.equal((await store.readPipeline()).find(x=>x.id===dnew.id).history.filter(x=>x.status==='Paid - license transfer in progress').length,1);
 const paidLink=findToken('/join/onboarding?',s=>s.includes('onboarding fee received')&&s.includes(dnew.email));
 assert.equal((await routes.monthly.POST(post('/api/onboarding/monthly',{t:paidLink,consent:true}))).status,403);
 jar.p1_billing_return=newSigned;
 const returnResult=await routes.callback.GET(get('/api/onboarding/billing-return?checkout=returned'));assert.equal(returnResult.status,303);
 assert.equal(t.readAgent(new URL(returnResult.headers.get('location')).searchParams.get('t'),['paid']).pay.ref,'pi_integrated');
 const brokerAff=t.brokerToken(dnew,[],{act:'affiliate',ref:t.readAgent(paidLink,['paid'])});
 assert.equal((await routes.affiliate.POST(post('/api/onboarding/affiliate',{t:brokerAff,confirm:true}))).status,200);
 const affiliateLink=findToken('/api/virtual-office?',s=>s.includes('Welcome to Prime 1 Realty')&&s.includes(dnew.email));
 assert.equal((await routes.monthly.POST(post('/api/onboarding/monthly',{t:affiliateLink,consent:false}))).status,409);
 assert.equal(sessions.size,1);
 const monthlyStart=await routes.monthly.POST(post('/api/onboarding/monthly',{t:affiliateLink,consent:true}));assert.equal(monthlyStart.status,200);
 assert.equal(sessions.size,2);const two=[...sessions.values()][1];assert.equal(two.amount_total,5900);assert.equal(two.mode,'subscription');
 two.status='complete';two.payment_status='paid';two.subscription='sub_integrated';
 const sub={object:'subscription',id:two.subscription,livemode:false,customer:one.customer,status:'active',cancel_at_period_end:false,trial_end:null,metadata:two.metadata,latest_invoice:'in_integrated',items:{has_more:false,data:[{quantity:1,price:{currency:'usd',unit_amount:5900,recurring:{interval:'month',interval_count:1}}}]}};
 const invoice={object:'invoice',livemode:false,customer:one.customer,subscription:sub.id,currency:'usd',status:'open',amount_paid:0,amount_due:5900};
 subs.set(sub.id,sub);invoices.set(sub.latest_invoice,invoice);
 assert.equal((await (await routes.monthly.POST(post('/api/onboarding/monthly',{t:affiliateLink,poll:true}))).json()).pending,true);
 invoice.status='paid';invoice.amount_paid=5900;
 assert.equal((await (await routes.monthly.POST(post('/api/onboarding/monthly',{t:affiliateLink,poll:true}))).json()).complete,true);
 assert.equal((await (await routes.monthly.POST(post('/api/onboarding/monthly',{t:affiliateLink,consent:true}))).json()).complete,true);
 assert.equal(sessions.size,2);assert.equal(customers.size,1);
 console.log('PASS integrated actual application routes: broker new enrollment check, signature, hosted checkout, ACH pending, authenticated payment settlement, return recovery, broker affiliation, explicit monthly authorization, first paid invoice, repeat requests create no second customer or charge.');
 process.env.VERCEL_ENV='production';
 assert.equal(steps.paymentMode(),'review');
 assert.equal((await routes.monthly.POST(post('/api/onboarding/monthly',{t:affiliateLink,consent:true}))).status,409);
 // The access register now fails closed when production storage is missing.
 assert.equal((await routes.pay.POST(post('/api/onboarding/pay',{t:newSigned}))).status,403);
 assert.equal(sessions.size,2);assert.equal(customers.size,1);
 delete process.env.VERCEL_ENV;
 console.log('PASS production still refuses integrated-test collection; prior paid applicant blocked and existing records untouched.');
 const now=Math.floor(Date.now()/1000);process.env.RECRUITING_REVOKED_BEFORE=JSON.stringify({[a.id]:now});assert.equal(t.readAgent(aff,['affiliated']),null);assert.ok(t.readAgent(affB,['affiliated']));console.log('PASS per-advisor legacy link revocation does not revoke second advisor.');
}finally{process.chdir(root);for(const k of Object.keys(process.env))if(!(k in oldEnv))delete process.env[k];Object.assign(process.env,oldEnv);globalThis.fetch=oldFetch;rmSync(tmp,{recursive:true,force:true});}
