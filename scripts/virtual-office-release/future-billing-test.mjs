// Real encrypted local CAS storage; simulated Stripe API, absolutely no live keys or network.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {randomBytes,createHmac} from 'node:crypto';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
const require=createRequire(import.meta.url),ts=require('typescript'),root=process.cwd();
const tmp=mkdtempSync(path.join(tmpdir(),'prime1-billing-test-'));
const modules=new Map();
function load(rel){
 if(modules.has(rel))return modules.get(rel).exports;
 const mod={exports:{}};modules.set(rel,mod);
 const source=readFileSync(path.join(root,'src',rel),'utf8');
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 Function('require','module','exports',js)(id=>{
  if(id==='server-only')return {};
  if(id==='@vercel/blob')return {get:()=>{throw Error('network prohibited')},put:()=>{throw Error('network prohibited')},list:()=>{throw Error('network prohibited')}};
  if(id.startsWith('@/'))return id.endsWith('.json')?JSON.parse(readFileSync(path.join(root,'src',id.slice(2)),'utf8')):load(id.slice(2)+'.ts');
  if(id.startsWith('.'))return load(path.normalize(path.join(path.dirname(rel),id))+'.ts');
  return require(id);
 },mod,mod.exports);return mod.exports;
}
const saved={...process.env},oldFetch=globalThis.fetch;
try{
 for(const k of Object.keys(process.env))if(/^(VERCEL|STRIPE|LISTING_STUDIO|FUTURE_BILLING)/.test(k))delete process.env[k];
 Object.assign(process.env,{LISTING_STUDIO_MODE:'local',LISTING_STUDIO_LOCAL_DIR:tmp,LISTING_STUDIO_KEY:randomBytes(32).toString('hex'),FUTURE_BILLING_TEST:'1'});
 globalThis.fetch=()=>{throw Error('network prohibited')};
 const {futureBilling}=load('lib/recruiting/future-billing.ts'),{isolatedBillingStore}=load('lib/recruiting/future-billing-store.ts');
 const {stripeSandboxProvider,stripeBillingProvider}=load('lib/recruiting/stripe-sandbox-provider.ts');
 const sandboxCatalog={accountId:'acct_fixture',onboardingPriceId:'price_onboarding',monthlyPriceId:'price_monthly',paymentConfigurationId:'pmc_fixture',livemode:false};
 const fixturePrice=(id,monthly)=>({object:'price',id,active:true,livemode:false,currency:'usd',unit_amount:monthly?5900:14900,billing_scheme:'per_unit',type:monthly?'recurring':'one_time',recurring:monthly?{interval:'month',interval_count:1,usage_type:'licensed'}:null});
 const pm={available:true,display_preference:{value:'on'}};
 const stripeRequests=[];
 const fakeStripe=async(url,init)=>{
   const route=url.replace('https://api.stripe.com/v1/','');stripeRequests.push({route,method:init.method,headers:init.headers,body:init.body?.toString()});
   const values={account:{object:'account',id:'acct_fixture'},'prices/price_onboarding':fixturePrice('price_onboarding',false),'prices/price_monthly':fixturePrice('price_monthly',true),'payment_method_configurations/pmc_fixture':{object:'payment_method_configuration',id:'pmc_fixture',is_default:false,active:true,livemode:false,card:pm,us_bank_account:pm},'checkout/sessions':{object:'checkout.session',id:'cs_test_fixture',livemode:false},'checkout/sessions/cs_test_fixture':{object:'checkout.session',id:'cs_test_fixture',livemode:false}};
   return new Response(JSON.stringify(values[route]??{}),{status:values[route]?200:404});
 };
 const testSecret='rk_test_fictional_fixture_only';
 await assert.rejects(stripeSandboxProvider({secret:'rk_live_fictional_fixture_only',catalog:sandboxCatalog}, fakeStripe),/sandbox/);
 assert.equal(stripeRequests.length,0);
 const sandbox=await stripeSandboxProvider({secret:testSecret,catalog:sandboxCatalog},fakeStripe);
 assert.equal(stripeRequests.length,4);
 const params={mode:'payment',customer:'cus_fixture','metadata[prime1_fee]':'onboarding','line_items[0][price]':'price_onboarding','line_items[0][quantity]':'1',payment_method_configuration:'pmc_fixture'};
 const idempotencyKey='prime1-checkout-00000000-0000-4000-8000-000000000001';
 await sandbox.provider.create({fields:params,idempotencyKey});
 assert.equal(stripeRequests.at(-1).method,'POST');
 assert.equal(stripeRequests.at(-1).headers['Idempotency-Key'],idempotencyKey);
 assert.equal(new URLSearchParams(stripeRequests.at(-1).body).get('line_items[0][price]'),'price_onboarding');
 await assert.rejects(sandbox.provider.create({fields:{...params,'line_items[0][price]':'price_monthly'},idempotencyKey}),/catalog/);
 assert.throws(()=>sandbox.provider.session('cs_live_fixture'),/identifier/);
 await assert.rejects(stripeSandboxProvider({secret:testSecret,catalog:{...sandboxCatalog,accountId:'acct_wrong'}},fakeStripe),/Catalog/);
 console.log('PASS sandbox Stripe transport enforces account/catalog, test-only credential, price, restricted endpoint, and idempotency; no network calls');
 // Test the live adapter's mode boundary using fictional live-shaped responses.
 // This transport never reaches Stripe and uses fictional keys/identifiers only.
 let liveCalls=0;const liveCatalog={...sandboxCatalog,livemode:true};
 const liveFixture=async(url,init)=>{
  const route=url.replace('https://api.stripe.com/v1/','');liveCalls++;assert.equal(init.headers.Authorization,'Bearer rk_live_fictional_fixture_only');
  const values={account:{object:'account',id:'acct_fixture'},'prices/price_onboarding':{...fixturePrice('price_onboarding',false),livemode:true},'prices/price_monthly':{...fixturePrice('price_monthly',true),livemode:true},'payment_method_configurations/pmc_fixture':{object:'payment_method_configuration',id:'pmc_fixture',is_default:false,active:true,livemode:true,card:pm,us_bank_account:pm},'checkout/sessions/cs_live_fixture':{object:'checkout.session',id:'cs_live_fixture',livemode:true}};
  return new Response(JSON.stringify(values[route]??{}),{status:values[route]?200:404});
 };
 await assert.rejects(stripeBillingProvider({secret:'rk_live_fictional_fixture_only',catalog:liveCatalog},liveFixture));
 await assert.rejects(stripeBillingProvider({secret:'sk_live_fictional_fixture_only',catalog:liveCatalog,liveAuthorized:true},liveFixture));
 await assert.rejects(stripeSandboxProvider({secret:testSecret,catalog:liveCatalog},liveFixture));
 assert.equal(liveCalls,0);
 const live=await stripeBillingProvider({secret:'rk_live_fictional_fixture_only',catalog:liveCatalog,liveAuthorized:true},liveFixture);
 assert.equal(liveCalls,4);
 assert.throws(()=>live.provider.session('cs_test_fixture'),/identifier/);
 assert.equal((await live.provider.session('cs_live_fixture')).livemode,true);
 const disabled=load('lib/recruiting/integrated-billing-config.ts');
 process.env.VERCEL_ENV='production';process.env.PRIME1_STRIPE_LIVE_KEY='rk_live_fictional_fixture_only';process.env.PRIME1_LIVE_BILLING_RELEASE='2026.12.27-R3';
 assert.equal(disabled.integratedBillingMode(),'disabled');
 assert.throws(()=>load('lib/recruiting/future-billing-store.ts').productionBillingStore());
 delete process.env.VERCEL_ENV;delete process.env.PRIME1_STRIPE_LIVE_KEY;delete process.env.PRIME1_LIVE_BILLING_RELEASE;
 console.log('PASS live-shaped transport simulation: explicit release required, restricted key only, cross-mode sessions rejected and production remains disabled without all prereqs.');

 const store=isolatedBillingStore();
 let time=1800000000000,seq=0,calls=0,loseResponse=false;
 const byKey=new Map(),sessions=new Map(),subs=new Map(),invoices=new Map();
 const provider={
  async create(plan){
   calls++;
   if(byKey.has(plan.idempotencyKey))return structuredClone(byKey.get(plan.idempotencyKey));
   const f=plan.fields,purpose=f['metadata[prime1_fee]'],id='cs_test_fixture'+(++seq), amount=Number(f['line_items[0][price_data][unit_amount]']);
   assert.equal(f['payment_method_types[0]'],'card');assert.equal(f['payment_method_types[1]'],'us_bank_account');
   const session={object:'checkout.session',id,livemode:false,mode:f.mode,customer:f.customer,client_reference_id:f.client_reference_id,metadata:{applicant:f.client_reference_id,prime1_fee:purpose,claim:f['metadata[claim]']},status:'open',payment_status:'unpaid',currency:'usd',amount_subtotal:amount,amount_total:amount,url:'https://checkout.stripe.com/c/pay/'+id};
   byKey.set(plan.idempotencyKey,session);sessions.set(id,session);
   if(loseResponse){loseResponse=false;throw Error('Simulated lost response after provider creation');}
   return structuredClone(session);
  },
  async session(id){return structuredClone(sessions.get(id));},
  async subscription(id){return structuredClone(subs.get(id));},
  async invoice(id){return structuredClone(invoices.get(id));}
 };
 const config={packetVersion:'future-fixture',origin:'https://example.invalid',livemode:false,now:()=>time};
 const service=futureBilling(store,provider,config), a='P1-DEMO01',b='P1-DEMO02',c='P1-DEMO03',d='P1-DEMO04';
 const enroll=id=>({applicantId:id,packetVersion:config.packetVersion,customerId:'cus_Fixture'+id.slice(-2),verifiedNewEnrollment:true,verifiedSignedPacket:true});
 assert.throws(()=>futureBilling(store,provider,{...config,livemode:true}));
 assert.throws(()=>futureBilling(store,provider,{...config,packetVersion:'legacy-2026-12'}));
 assert.equal(await service.enrollNew({...enroll(a),verifiedNewEnrollment:false}),false);
 assert.equal(await service.enrollNew({...enroll(a),verifiedSignedPacket:false}),false);
 assert.deepEqual(await service.start(a,'onboarding'),{action:'review'});assert.equal(calls,0);
 assert.equal(await service.enrollNew(enroll(a)),true);
 assert.equal(await service.enrollNew(enroll(a)),false);
 assert.deepEqual(await service.start(a,'platform'),{action:'blocked'});
 // Concurrent retries may return a safe review response, but only ONE provider object may exist.
 const race=await Promise.allSettled(Array.from({length:8},()=>service.start(a,'onboarding')));
 assert.ok(race.some(v=>v.status==='fulfilled'&&v.value.action==='checkout'));
 assert.equal(sessions.size,1);
 const first=[...sessions.values()][0];assert.equal(first.amount_total,14900);
 assert.equal((await service.start(a,'onboarding')).action,'checkout');
 assert.equal(sessions.size,1);
 console.log('PASS missing/new/legacy enrollment gates, duplicate enrollment rejection, encrypted durable checkout reservation, eight concurrent requests create one session');
 first.status='complete';first.payment_status='unpaid';
 assert.equal((await service.reconcile(a,'onboarding')).action,'wait');
 assert.equal((await service.start(a,'onboarding')).action,'wait');
 assert.equal(await service.authorizeMonthly(a,true,true),false);
 first.payment_status='paid';first.payment_intent='pi_fixture';
 first.amount_total=14800;
 assert.equal((await service.reconcile(a,'onboarding')).action,'review');
 first.amount_total=14900;first.customer='cus_Wrong';
 assert.equal((await service.reconcile(a,'onboarding')).action,'review');
 first.customer='cus_Fixture01';
 const paid=await Promise.all(Array.from({length:6},()=>service.reconcile(a,'onboarding')));
 assert.ok(paid.every(x=>x.action==='complete'||x.action==='review'));
 assert.equal((await store.read(a)).state.onboarding,'paid');
 const before=calls;assert.equal((await service.start(a,'onboarding')).action,'complete');assert.equal(calls,before);
 assert.deepEqual(await service.start(a,'platform'),{action:'blocked'});
 console.log('PASS ACH pending cannot count as paid; wrong amount/customer rejected; repeated paid notifications cannot create new checkout');
 assert.equal(await service.authorizeMonthly(a,true,false),false);
 assert.equal(await service.authorizeMonthly(a,false,true),false);
 assert.equal(await service.authorizeMonthly(a,true,true),true);
 assert.equal((await service.start(a,'platform')).action,'checkout');
 const recurring=[...sessions.values()][1];assert.equal(recurring.amount_total,5900);assert.equal(recurring.mode,'subscription');
 recurring.status='complete';recurring.payment_status='paid';recurring.subscription='sub_fixture';
 const sub={object:'subscription',id:recurring.subscription,livemode:false,customer:first.customer,status:'active',cancel_at_period_end:false,trial_end:null,metadata:recurring.metadata,latest_invoice:'in_fixture',items:{has_more:false,data:[{quantity:1,price:{currency:'usd',unit_amount:5900,recurring:{interval:'month',interval_count:1}}}]}};
 const invoice={object:'invoice',livemode:false,customer:first.customer,subscription:sub.id,currency:'usd',status:'open',amount_paid:0,amount_due:5900};
 subs.set(sub.id,sub);invoices.set(sub.latest_invoice,invoice);
 assert.equal((await service.reconcile(a,'platform')).action,'wait');
 invoice.status='paid';invoice.amount_paid=5900;
 assert.equal((await service.reconcile(a,'platform')).action,'complete');
 assert.equal((await store.read(a)).state.platform,'active');
 assert.equal((await service.start(a,'platform')).action,'complete');assert.equal(sessions.size,2);
 console.log('PASS $59 separate monthly checkout requires confirmed affiliation, explicit consent, exact subscription and paid invoice');
 // A failed network response after Stripe created the session still uses the same idempotency key.
 await service.enrollNew(enroll(b));loseResponse=true;
 await assert.rejects(service.start(b,'onboarding'),/lost response/);
 assert.equal(sessions.size,3);
 // New service instance with same durable store simulates application restart.
 const restarted=futureBilling(isolatedBillingStore(),provider,config);
 assert.equal((await restarted.start(b,'onboarding')).action,'checkout');assert.equal(sessions.size,3);
 await service.enrollNew(enroll(c));loseResponse=true;
 await assert.rejects(service.start(c,'onboarding'),/lost response/);
 const oldCalls=calls;time+=25*3600*1000;
 assert.equal((await restarted.start(c,'onboarding')).action,'review');assert.equal(calls,oldCalls);
 console.log('PASS persisted checkout survives restart and lost response; stale uncertain reservation never auto-recreates customer checkout');
 await service.enrollNew(enroll(d));assert.equal((await service.start(d,'onboarding')).action,'checkout');
 const expired=[...sessions.values()].at(-1);expired.status='expired';
 assert.equal((await service.start(d,'onboarding')).action,'review');assert.equal(sessions.size,5);
 for(const f of readdirSync(tmp).filter(x=>x.endsWith('.json'))){const s=readFileSync(path.join(tmp,f),'utf8');assert.ok(!s.includes('cus_Fixture')&&!s.includes('P1-DEMO')&&!s.includes('checkout.stripe.com'));}
 // Authenticated callbacks can recover a lost response and finish payment without a return-page visit.
 const e='P1-DEMO05';await service.enrollNew(enroll(e));loseResponse=true;
 await assert.rejects(service.start(e,'onboarding'),/lost response/);
 const eventSession=[...sessions.values()].at(-1);
 const secret='whsec_fixture_only';
 const signed=(type,session,live=false)=>{const body=JSON.stringify({object:'event',id:'evt_fixture',type,livemode:live,data:{object:session}}),stamp=Math.floor(time/1000);return [body,'t='+stamp+',v1='+createHmac('sha256',secret).update(stamp+'.'+body).digest('hex'),secret]};
 eventSession.status='complete';eventSession.payment_status='unpaid';
 const pending=signed('checkout.session.completed',eventSession);
 await assert.rejects(service.handleCheckoutEvent(pending[0]+' ',pending[1],pending[2]),/signature/);
 assert.equal((await service.handleCheckoutEvent(...signed('checkout.session.completed',eventSession,true))).action,'ignored');
 assert.equal((await service.handleCheckoutEvent(...signed('checkout.session.completed',{...eventSession,customer:'cus_Other'}))).action,'ignored');
 assert.equal((await service.handleCheckoutEvent(...pending)).action,'wait');
 assert.equal((await store.read(e)).claims.onboarding.sessionId,eventSession.id);
 assert.equal((await service.handleCheckoutEvent(...signed('checkout.session.async_payment_failed',eventSession))).action,'review');
 eventSession.payment_status='paid';eventSession.payment_intent='pi_fixture_callback';
 const success=signed('checkout.session.async_payment_succeeded',eventSession);
 assert.equal((await service.handleCheckoutEvent(...success)).action,'complete');
 assert.equal((await service.handleCheckoutEvent(...success)).action,'complete');
 assert.equal((await store.read(e)).state.onboarding,'paid');
 assert.equal(sessions.size,6);
 console.log('PASS signed delayed-payment callback recovers lost response, ignores cross-customer/live events, rejects tampering, handles failure and replay without new payments');
 process.env.STRIPE_SECRET_KEY='never-a-real-key';assert.throws(()=>isolatedBillingStore());
 console.log('PASS expired sessions blocked, encrypted records, live credential blocks isolated ledger; no live calls or payments');
}finally{globalThis.fetch=oldFetch;for(const k of Object.keys(process.env))delete process.env[k];Object.assign(process.env,saved);rmSync(tmp,{recursive:true,force:true});}
