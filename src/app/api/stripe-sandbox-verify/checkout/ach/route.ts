// Sandbox fixture checkout only. This branch is protected by existing Vercel team authentication.
// No production applicant data, real payments, new access credentials, or affiliation changes.
import { connection } from 'next/server';
const ACCOUNT='acct_1SKhniFUz2rceq3x', CONFIG='pmc_1UrIdaFUz2rceq3xom7fkmYe';
const ONBOARDING='price_1UrIbAFUz2rceq3xFeJygpL1', MONTHLY='price_1UrIbRFUz2rceq3x8hIQMHAR';
const FIXTURE='prime1-virtual-office-ach-qa-20261227';
const PATH='/api/stripe-sandbox-verify/checkout/ach';
const safeHeaders={'Cache-Control':'private, no-store','Content-Type':'text/html; charset=utf-8','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self' https://checkout.stripe.com; frame-ancestors 'none'"};
type Data=Record<string,unknown>;
const obj=(v:unknown):Data=>v&&typeof v==='object'&&!Array.isArray(v)?v as Data:{};
const id=(v:unknown,prefix:string):v is string=>typeof v==='string'&&v.startsWith(prefix)&&/^[A-Za-z0-9_]+$/.test(v);
const authorized=()=>process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='test/virtual-office-stripe-sandbox'&&/^(sk|rk)_test_[A-Za-z0-9_]{16,}$/.test(process.env.PRIME1_STRIPE_SANDBOX_KEY||'');
function html(content:string,status=200){return new Response('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Prime 1 Realty ACH sandbox checkout</title><style>body{font:16px system-ui,sans-serif;max-width:660px;margin:60px auto;padding:24px;color:#181818;background:#fafafa}main{background:white;padding:30px;border:1px solid #ddd;border-radius:12px}h1{font-size:26px}label{display:block;margin:15px 0}button{font:inherit;background:#181818;color:white;padding:12px 18px;border:0;border-radius:6px;cursor:pointer}small{color:#555}a{color:#222}</style></head><body><main><h1>Prime 1 Realty ACH sandbox checkout</h1><p>Fictional test applicant. No real charge, no live account access, no change to any existing advisor.</p>'+content+'</main></body></html>',{status,headers:safeHeaders});}
async function stripe(path:string, fields?:Record<string,string>, key?:string):Promise<Data>{
 const h:Record<string,string>={Authorization:'Bearer '+process.env.PRIME1_STRIPE_SANDBOX_KEY};
 if(fields){if(!key)throw Error('Missing idempotency');h['Content-Type']='application/x-www-form-urlencoded';h['Idempotency-Key']=FIXTURE+'-'+key;}
 const r=await fetch('https://api.stripe.com/v1/'+path,{method:fields?'POST':'GET',headers:h,body:fields?new URLSearchParams(fields):undefined,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!r.ok) throw Error('Stripe sandbox request failed ('+r.status+')');
 const value=obj(await r.json());if(path!=='account'&&value.livemode!==false)throw Error('Non-test response rejected');return value;
}
async function verifyAccount(){const a=await stripe('account');if(a.id!==ACCOUNT||a.object!=='account')throw Error('Sandbox account mismatch');}
async function verifyPrice(purpose:'onboarding'|'monthly'){
 const expected=purpose==='onboarding'?ONBOARDING:MONTHLY;
 const p=await stripe('prices/'+expected), c=await stripe('payment_method_configurations/'+CONFIG);
 const enabled=(v:unknown)=>obj(v).available===true&&obj(obj(v).display_preference).value==='on';
 if(p.id!==expected||p.active!==true||p.currency!=='usd'||p.unit_amount!==(purpose==='onboarding'?14900:5900)||p.type!==(purpose==='onboarding'?'one_time':'recurring')||(purpose==='monthly'&&(obj(p.recurring).interval!=='month'||obj(p.recurring).interval_count!==1))||c.id!==CONFIG||c.active!==true||c.is_default!==false||!enabled(c.card)||!enabled(c.us_bank_account))throw Error('Catalog mismatch');
}
function owns(s:Data,purpose:'onboarding'|'monthly'){return id(s.id,'cs_test_')&&s.object==='checkout.session'&&s.livemode===false&&s.mode===(purpose==='onboarding'?'payment':'subscription')&&s.currency==='usd'&&s.amount_total===(purpose==='onboarding'?14900:5900)&&s.amount_subtotal===(purpose==='onboarding'?14900:5900)&&s.client_reference_id==='P1-QAACH1'&&obj(s.metadata).fixture===FIXTURE&&obj(s.metadata).purpose===purpose&&id(s.customer,'cus_');}
function paid(s:Data){return owns(s,'onboarding')&&s.status==='complete'&&s.payment_status==='paid'&&id(s.payment_intent,'pi_');}
const landing='<form method="post"><input type="hidden" name="action" value="onboarding"><label><input type="checkbox" name="approval" required> Simulate broker approval for this fictional applicant</label><label><input type="checkbox" name="signature" required> Simulate signed agreement for this fictional applicant</label><button type="submit">Test $149 ACH Checkout</button></form>';
export async function GET(req:Request){
 await connection(); if(!authorized())return new Response('Not found',{status:404});
 try{await verifyAccount();const sessionId=new URL(req.url).searchParams.get('session_id');if(!sessionId)return html(landing);if(!id(sessionId,'cs_test_'))return html('<p>Invalid test session.</p>',400);
 const s=await stripe('checkout/sessions/'+sessionId);
 if(paid(s)) return html('<h2>$149 onboarding payment confirmed in Stripe sandbox</h2><p>Verified exact amount, checkout, payment intent, test account and fictional customer.</p><form method="post" action="'+PATH+'"><input type="hidden" name="action" value="monthly"><input type="hidden" name="session" value="'+sessionId+'"><label><input type="checkbox" name="affiliation" required> Simulate broker confirmation of affiliation</label><label><input type="checkbox" name="consent" required> Simulate explicit recurring fee consent</label><button type="submit">Test $59 monthly Checkout</button></form>');
 if(owns(s,'monthly')&&s.status==='complete'&&s.payment_status==='paid'&&id(s.subscription,'sub_')){const sub=await stripe('subscriptions/'+s.subscription); if(id(sub.latest_invoice,'in_')){const invoice=await stripe('invoices/'+sub.latest_invoice), items=obj(sub.items), data=Array.isArray(items.data)?items.data:[], item=obj(data[0]), price=obj(item.price), parent=obj(obj(invoice.parent).subscription_details); if(sub.id===s.subscription&&sub.customer===s.customer&&sub.status==='active'&&obj(sub.metadata).fixture===FIXTURE&&obj(sub.metadata).purpose==='monthly'&&data.length===1&&item.quantity===1&&price.id===MONTHLY&&price.unit_amount===5900&&obj(price.recurring).interval==='month'&&invoice.status==='paid'&&invoice.customer===s.customer&&(invoice.subscription??parent.subscription)===sub.id&&invoice.amount_paid===5900&&invoice.amount_due===5900) return html('<h2>$59 monthly subscription and first paid invoice verified</h2><p>Sandbox test only. Both fees have now been verified against Stripe records. No real charge.</p>');}}
 if(owns(s,'onboarding')||owns(s,'monthly'))return html('<h2>Payment is not yet verified paid</h2><p>Checkout status remains pending or incomplete. No affiliation or monthly activation is granted.</p><p>Refresh this page to recheck.</p>');return html('<p>Session does not match the sandbox fixture.</p>',400);
 }catch{return html('<p>Sandbox verification could not complete. No live payments are enabled.</p>',503);}
}
export async function POST(req:Request){
 await connection();if(!authorized())return new Response('Not found',{status:404});const origin=new URL(req.url).origin;if(req.headers.get('origin')!==origin)return html('<p>Invalid request origin.</p>',403);
 try{await verifyAccount();const f=await req.formData(),action=f.get('action');let customer:string,purpose:'onboarding'|'monthly';
 if(action==='onboarding'){if(f.get('approval')!=='on'||f.get('signature')!=='on')return html('<p>Fixture approval and signature are required.</p>',403);purpose='onboarding';await verifyPrice(purpose);const c=await stripe('customers',{name:'Prime 1 QA ACH Fictional Applicant','metadata[fixture]':FIXTURE},'customer');if(!id(c.id,'cus_')||obj(c.metadata).fixture!==FIXTURE)throw Error('Customer mismatch');customer=c.id;}
 else if(action==='monthly'){if(f.get('affiliation')!=='on'||f.get('consent')!=='on')return html('<p>Fixture affiliation and recurring consent required.</p>',403);const sId=f.get('session');if(!id(sId,'cs_test_'))return html('<p>Missing paid onboarding session.</p>',403);const prior=await stripe('checkout/sessions/'+sId);if(!paid(prior)||!id(prior.customer,'cus_'))return html('<p>Onboarding must be confirmed paid.</p>',403);purpose='monthly';await verifyPrice(purpose);customer=prior.customer;}
 else return html('<p>Invalid action.</p>',400);
 const fields:Record<string,string>={mode:purpose==='onboarding'?'payment':'subscription',customer,client_reference_id:'P1-QAACH1','metadata[fixture]':FIXTURE,'metadata[purpose]':purpose,'line_items[0][price]':purpose==='onboarding'?ONBOARDING:MONTHLY,'line_items[0][quantity]':'1',payment_method_configuration:CONFIG,success_url:origin+PATH+'?session_id={CHECKOUT_SESSION_ID}',cancel_url:origin+PATH};
 if(purpose==='monthly'){fields['subscription_data[metadata][fixture]']=FIXTURE;fields['subscription_data[metadata][purpose]']='monthly';}
 const session=await stripe('checkout/sessions',fields,purpose);if(!owns(session,purpose)||session.customer!==customer||typeof session.url!=='string')throw Error('Session mismatch');const u=new URL(session.url);if(u.origin!=='https://checkout.stripe.com'||u.username||u.password)throw Error('Checkout host mismatch');return Response.redirect(u,303);
 }catch(e){const msg=e instanceof Error&&/^Stripe sandbox request failed \(\d{3}\)$/.test(e.message)?e.message:'Sandbox checkout could not start';return html('<p>'+msg+'. No live payments are enabled.</p>',503);}
}
