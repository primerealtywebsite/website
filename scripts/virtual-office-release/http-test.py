"""Smoke-test the actual built site on loopback with synthetic credentials and no live email."""
import os, subprocess, tempfile, secrets, base64, hashlib, hmac, json, time, urllib.request, urllib.error
from pathlib import Path
secret=secrets.token_hex(32); port=39279; origin=f'http://127.0.0.1:{port}'
def enc(x):return base64.urlsafe_b64encode(x).decode().rstrip('=')
def token(id,first,last,stage='affiliated',kind='agent'):
 now=int(time.time());a={'id':id,'first':first,'last':last,'email':id.lower()+'@example.invalid','phone':'5550100','license':'FIXTURE','licenseType':'Test','track':'residential'}
 d={'k':kind,'a':a,'iat':now,'exp':now+3600}
 if kind=='agent':d.update(st=stage,sig={'name':first+' '+last,'at':'2026-12-27T12:00:00Z'},aff={'at':'2026-12-27T12:00:00Z'})
 else:d['flags']=[]
 body=enc(json.dumps(d,separators=(',',':')).encode());return body+'.'+enc(hmac.new(secret.encode(),('p1r:'+body).encode(),hashlib.sha256).digest())
def req(path,cookie=None,body=None,expected=200):
 heads={'User-Agent':'Prime1-local-regression'}
 if cookie:heads['Cookie']=cookie
 if body is not None:heads.update({'Content-Type':'application/json','Origin':origin})
 r=urllib.request.Request(origin+path,headers=heads,data=None if body is None else json.dumps(body).encode())
 try:
  with urllib.request.urlopen(r,timeout=20) as response:status,headers,payload=response.status,response.headers,response.read()
 except urllib.error.HTTPError as e:status,headers,payload=e.code,e.headers,e.read()
 assert status==expected,(path,status,expected,payload[:350]);return headers,payload
with tempfile.TemporaryDirectory() as temp:
 env={k:v for k,v in os.environ.items() if not k.startswith(('VERCEL','STRIPE','RESEND','LISTING_STUDIO','RECRUITING','GOOGLE_SHEETS','LEAD_','META_','PAYMENT_','ONBOARDING_PAYMENT','EMAIL_OUTBOX','AGENT_DOCS','CRM_','REVOKED_APPLICANTS'))}
 env.update(NEXT_TELEMETRY_DISABLED='1',IDX_PROXY='off',RECRUITING_SECRET=secret,RECRUITING_PIPELINE_MODE='local',RECRUITING_PIPELINE_LOCAL_DIR=temp+'/ledger',RECRUITING_PIPELINE_KEY=secrets.token_hex(32),EMAIL_OUTBOX=temp+'/outbox',LISTING_STUDIO_MODE='local',LISTING_STUDIO_LOCAL_DIR=temp+'/studio',LISTING_STUDIO_TEST_OUTBOX=temp+'/code',LISTING_STUDIO_KEY=secrets.token_hex(32))
 proc=subprocess.Popen(['node','node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',str(port)],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 try:
  for _ in range(45):
   try:req('/virtual-office');break
   except (OSError,urllib.error.URLError):time.sleep(.4)
  else:raise RuntimeError('local test server unavailable')
  A=token('P1-TEST01','Fictional','Alpha');B=token('P1-TEST02','Fictional','Beta');broker=token('P1-TEST01','Fictional','Alpha',kind='broker')
  for a,id in ((A,'P1-TEST01'),(B,'P1-TEST02')):
   h,p=req('/api/virtual-office/signature-record','p1_vo='+a);assert json.loads(p)['record']==id and 'no-store' in h['Cache-Control']
  req('/api/virtual-office/signature-record','p1_vo='+A,expected=200)
  req('/api/virtual-office/signature-record?id=P1-TEST02','p1_vo='+A,expected=400)
  req('/api/virtual-office/signature-record',expected=403)
  req('/api/agent-docs?f=onboarding-checklist&office=1&current=1',expected=403)
  req('/api/join/decision','p1_vo='+A,{'t':broker,'decision':'approve','dbpr':'Current, Active','disciplineReviewed':True},expected=403)
  h,p=req('/join/review?t='+broker,'p1_vo='+A);assert b'Broker sign-in required' in p
  for url,t in (('/virtual-office','p1_vo='+A),('/join/status?t='+token('P1-TEST01','Fictional','Alpha','pending'),None),('/join/review?t='+broker,None)):
   hdr,p=req(url,t);csp=hdr.get('Content-Security-Policy','')
   assert "connect-src 'self'" in csp and 'no-referrer' in hdr.get('Referrer-Policy',''),url
   assert b'connect.facebook.net/en_US/fbevents.js' not in p and b'www.clarity.ms/tag/' not in p and b'googletagmanager.com/gtag/js' not in p,url
  for url in ('/','/join','/sell-your-home','/tampa-bay-commercial-association-management'):
   req(url)
  print('PASS production build on loopback: private receipt isolation, broker-only decisions, private-page CSP/analytics exclusion, public recruitment/seller/CAM pages.')
 finally:
  proc.terminate();proc.wait(timeout=10)
