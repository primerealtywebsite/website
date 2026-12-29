import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { camAdLandingUrl, getCamClickReference, withoutOpenAiClickReferences, buildCamLeadEvent } from '../src/lib/openai-cam-attribution.ts';

const direct = 'https://www.prime1realty.net/property_management?utm_source=chatgpt&utm_medium=paid&utm_campaign=tampabay_cam_test&oppref=opaque_Test-1234&olref=other_ref#start';
const lead = {pageUrl: withoutOpenAiClickReferences(direct), clickReference: getCamClickReference(direct), consent:true, officeReceived:true, eventId:'6290e5c1-cedc-4af5-8b89-780a17290056',timestampMs:1798527303000};
test('only exact official campaign is eligible; no private, external, or untagged URLs',()=>{
  assert.ok(camAdLandingUrl(direct));
  for(const url of [direct.replace('www.prime1realty.net','example.invalid'), direct.replace('https:','http:'), direct.replace('property_management','virtual-office'),direct.replace('tampabay_cam_test','another_campaign'), direct.replace('utm_source=chatgpt','utm_source=google'),direct.replace('utm_medium=paid','utm_medium=organic'),'not a url']) assert.equal(camAdLandingUrl(url),null);
});
test('retains decoded opaque value and strips only OpenAI-specific references from the CAM lead URL',()=>{
  assert.equal(getCamClickReference(direct),'opaque_Test-1234');
  assert.equal(getCamClickReference(direct.replace('opaque_Test-1234','abc%2B12345678')),'abc+12345678');
  assert.equal(getCamClickReference(direct.replace('opaque_Test-1234','contact%40example.invalid')),null);
  const clean = new URL(lead.pageUrl);
  assert.equal(clean.searchParams.has('oppref'),false); assert.equal(clean.searchParams.has('olref'),false);
  assert.equal(clean.searchParams.get('utm_campaign'),'tampabay_cam_test'); assert.equal(clean.hash,'#start');
  const nonCam = 'https://www.prime1realty.net/join?utm_source=google&gclid=xyz';
  assert.equal(withoutOpenAiClickReferences(nonCam),nonCam);
});
test('valid event contains only exact minimal fields; never raw or hashed contact or proposal details',()=>{
  const event = buildCamLeadEvent({...lead,email:'not-transmitted@example.invalid',name:'not transmitted',budget:9000000,attachment:'private.pdf',ip:'192.0.2.1'});
  assert.deepEqual(event,{ id:'p1-cam-6290e5c1-cedc-4af5-8b89-780a17290056',type:'lead_created',timestamp_ms:1798527303000,oppref:'opaque_Test-1234',source_url:'https://www.prime1realty.net/property_management',action_source:'web',opt_out:true,data:{type:'customer_action'} });
  assert.equal(JSON.stringify(event).includes('example.invalid'),false);
});
test('requires affirmative consent, successful receipt, proper click reference, valid event ID and time',()=>{
  for (const patch of [{consent:false},{officeReceived:false},{clickReference:''},{clickReference:'person@example.invalid'},{clickReference:'x'.repeat(1025)},{eventId:'someone@example.invalid'},{timestampMs:NaN},{pageUrl:'https://www.prime1realty.net/virtual-office'}]) assert.equal(buildCamLeadEvent({...lead,...patch}),null);
  assert.ok(buildCamLeadEvent({...lead,eventId:'1798527303000-v4e8h'}));
});
// Import a test-only copy of the server module with its Next server-only marker
// replaced by a Node-test relative import. Production files remain unchanged.
const here = new URL('../src/lib/openai-capi.ts',import.meta.url);
const temp = mkdtempSync(path.join(tmpdir(),'prime1-cam-test-'));
try {
  const shared=pathToFileURL(path.resolve(new URL('../src/lib/openai-cam-attribution.ts',import.meta.url).pathname)).href;
  const content=readFileSync(here,'utf8').replace('import "server-only";','').replace('"@/lib/openai-cam-attribution"',JSON.stringify(shared));
  const server=path.join(temp,'openai-capi.ts');writeFileSync(server,content);
  const {sendOpenAiCamLead}=await import(pathToFileURL(server).href);
  test('server defaults to off and then validation-only; no real network or credentials',async()=>{
    const keys=['OPENAI_CAM_CONVERSIONS_ENABLED','NEXT_PUBLIC_OPENAI_CAM_MEASUREMENT','PRIVACY_POLICY_OPENAI_EFFECTIVE_DATE','OPENAI_CONVERSIONS_PIXEL_ID','OPENAI_CONVERSIONS_API_KEY','OPENAI_CAM_CONVERSIONS_VALIDATE_ONLY'];
    const old=Object.fromEntries(keys.map(k=>[k,process.env[k]])); const oldFetch=globalThis.fetch;
    const calls=[];
    globalThis.fetch=async (url,options)=>{calls.push({url,options});return new Response('',{status:200})};
    try {
      for(const k of keys)delete process.env[k];
      assert.deepEqual(await sendOpenAiCamLead(lead),{skipped:true});assert.equal(calls.length,0);
      process.env.OPENAI_CAM_CONVERSIONS_ENABLED='true';process.env.NEXT_PUBLIC_OPENAI_CAM_MEASUREMENT='true';process.env.PRIVACY_POLICY_OPENAI_EFFECTIVE_DATE='December 29, 2026';
      assert.deepEqual(await sendOpenAiCamLead(lead),{skipped:true});assert.equal(calls.length,0);
      process.env.OPENAI_CONVERSIONS_PIXEL_ID='test_only';process.env.OPENAI_CONVERSIONS_API_KEY='mock_not_a_secret';
      assert.deepEqual(await sendOpenAiCamLead({...lead,consent:false}),{skipped:true});assert.equal(calls.length,0);
      const result=await sendOpenAiCamLead(lead); assert.equal(result.ok,true);assert.equal(result.validateOnly,true);
      assert.equal(calls[0].url,'https://bzr.openai.com/v1/events?pid=test_only');assert.deepEqual(JSON.parse(calls[0].options.body),{validate_only:true,events:[buildCamLeadEvent(lead)]});
      assert.equal(calls[0].options.headers.Authorization,'Bearer mock_not_a_secret');
      process.env.OPENAI_CAM_CONVERSIONS_VALIDATE_ONLY='false';
      await sendOpenAiCamLead(lead);assert.equal(JSON.parse(calls[1].options.body).validate_only,false);
      globalThis.fetch=async()=>{throw Error('simulated timeout');};assert.equal((await sendOpenAiCamLead(lead)).ok,false);
    } finally {globalThis.fetch=oldFetch;for(const k of keys){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}}
  });
} finally {rmSync(temp,{recursive:true,force:true});}
