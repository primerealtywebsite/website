"""Loopback integration; tests broker controls with exclusively fictional data.
Run against npm run build:webpack. Does not use real accounts, credentials, or emails.
"""
import base64,hashlib,hmac,html,json,os,re,secrets,subprocess,tempfile,time
import urllib.request,urllib.error,urllib.parse
from pathlib import Path

root=Path.cwd(); port=39283; origin=f"http://127.0.0.1:{port}"
secret=secrets.token_hex(32); enc=lambda d:base64.urlsafe_b64encode(d).decode().rstrip("=")
def applicant_id(email):
    h=hmac.new(b"prime1-applicant-id",email.lower().encode(),hashlib.sha256).digest()
    alpha="ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    return "P1-"+"".join(alpha[x%len(alpha)] for x in h[:6])
def agent(email,stage="affiliated"):
    now=int(time.time()); a=dict(id=applicant_id(email),first="Fictional",last="Advisor",email=email,phone="5550100",license="FIXTURE",licenseType="Test",track="residential")
    d=dict(k="agent",st=stage,a=a,iat=now,exp=now+3600,packetVersion="2026.12.27-R3",aff=dict(at="2026-12-27T12:00:00Z"))
    body=enc(json.dumps(d,separators=(",",":")).encode())
    return body+"."+enc(hmac.new(secret.encode(),("p1r:"+body).encode(),hashlib.sha256).digest())
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):return None
opener=urllib.request.build_opener(NoRedirect())
def req(path,cookie=None,obj=None,form=None,expect=200,from_origin=origin,fetch_site=None):
    headers={"User-Agent":"Prime1-local-regression"}; data=None
    if cookie:headers["Cookie"]=cookie
    if obj is not None:
        headers.update({"Content-Type":"application/json","Origin":from_origin});data=json.dumps(obj).encode()
    if form is not None:
        headers.update({"Content-Type":"application/x-www-form-urlencoded","Origin":from_origin});data=urllib.parse.urlencode(form).encode()
    if fetch_site is not None:headers.update({"Sec-Fetch-Site":fetch_site,"Sec-Fetch-Mode":"navigate","Sec-Fetch-Dest":"document"})
    r=urllib.request.Request(origin+path,headers=headers,data=data)
    try:
        with opener.open(r,timeout=25) as response:status,head,content=response.status,response.headers,response.read()
    except urllib.error.HTTPError as e:status,head,content=e.code,e.headers,e.read()
    assert status==expect,(path,status,expect,content[:300]);return head,content
email="sample@fictional.invalid"; identifier=applicant_id(email); second=agent("second@fictional.invalid"); legacy=agent(email)
cookie="p1_vo="+legacy; second_cookie="p1_vo="+second
resource="/api/agent-docs?f=mortgage-financing&office=1&current=1"; signature="/api/virtual-office/signature-record"
route="/broker-office/advisors"; created=[]
def form(action,expected,**kwargs):
    data=dict(id=identifier,expected=expected,first="Fictional",last="Advisor",email=email,license="FIXTURE",track="residential",historicalStage="Records verified",evidence="Fictional local records for QA only",note="Fictional local broker test",action=action,verified="yes",confirm="yes")
    data.update(kwargs);return data
def invitation(content):
    match=re.search(rb'<input readonly value="([^"]+)"',content);assert match
    full=html.unescape(match.group(1).decode())
    u=urllib.parse.urlparse(full);return u.path+"?"+u.query,{k:v[0] for k,v in urllib.parse.parse_qs(u.query).items()}
with tempfile.TemporaryDirectory() as tmp:
    env={k:v for k,v in os.environ.items() if not k.startswith(("VERCEL","STRIPE","RESEND","LISTING_STUDIO","RECRUITING","GOOGLE_SHEETS","LEAD_","META_","PAYMENT_","ONBOARDING_PAYMENT","EMAIL_OUTBOX","AGENT_DOCS","CRM_","REVOKED_APPLICANTS","COMMERCIAL_"))}
    env.update(NEXT_TELEMETRY_DISABLED="1",IDX_PROXY="off",PRIME1_DOCUMENT_RELEASE="2026.12.27-R3",RECRUITING_SECRET=secret,RECRUITING_PIPELINE_MODE="local",RECRUITING_PIPELINE_LOCAL_DIR=tmp+"/ledger",RECRUITING_PIPELINE_KEY=secrets.token_hex(32),EMAIL_OUTBOX=tmp+"/outbox",LISTING_STUDIO_MODE="local",LISTING_STUDIO_LOCAL_DIR=tmp+"/studio",LISTING_STUDIO_TEST_OUTBOX=tmp+"/code",LISTING_STUDIO_KEY=secrets.token_hex(32))
    fixture_dir=root/"private/onboarding/versions/2026.12.27-R3";fixture_dir.mkdir(parents=True,exist_ok=True)
    for name in ["mortgage-financing","independent-contractor-agreement"]:
        f=fixture_dir/(name+".pdf")
        if not f.exists():f.write_bytes(b"%PDF-1.4\nFICTIONAL QA ONLY\n%%EOF\n");created.append(f)
    proc=subprocess.Popen(["node","node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",str(port)],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try:req("/virtual-office");break
            except (OSError,urllib.error.URLError):time.sleep(.5)
        else:raise RuntimeError("Loopback unavailable")
        req(route,expect=403);req(route,cookie,expect=403);req(route,cookie,form=form("record",0),expect=403)
        req(resource,cookie);req(resource,second_cookie)
        req("/api/listing-studio",obj={"action":"requestBrokerCode"})
        code=Path(tmp+"/code/broker-code.txt").read_text()
        h,_=req("/api/listing-studio",obj={"action":"verifyBrokerCode","code":code});broker=h["Set-Cookie"].split(";")[0]
        _,body=req(route,broker);assert b"Advisor access &amp; record reconciliation" in body
        req(route,broker,form=form("record",0),from_origin="https://other.invalid",expect=403)
        req(route,broker,form=form("record",0),from_origin="null",expect=403)
        req(route,broker,form=form("record",0),from_origin="null",fetch_site="cross-site",expect=403)
        req(route,broker,form=form("record",0),from_origin="https://other.invalid",fetch_site="same-origin",expect=403)
        req(route,broker,form=form("record",0,email="mismatch@fictional.invalid"),expect=409)
        req(route,broker,form=form("record",0,confirm="no"),expect=400)
        req(route,broker,form=form("record",0),from_origin="null",fetch_site="same-origin",expect=303)
        req(resource,cookie);req(resource,second_cookie)
        _,body=req(route+"?id="+identifier,broker);assert b"Legacy links unchanged" in body
        req(route,broker,form=form("issue",0),expect=409)
        f=form("issue",1);del f["verified"];req(route,broker,form=f,expect=400)
        _,body=req(route,broker,form=form("issue",1),from_origin="null",fetch_site="same-origin")
        path,params=invitation(body)
        req(resource,cookie,expect=403);req(resource,second_cookie)
        req("/api/agent-docs?f=independent-contractor-agreement&t="+urllib.parse.quote(agent(email,"approved")),expect=403)
        req(path);req(path) # link preview must not redeem
        req("/api/virtual-office/redeem",form=params,from_origin="https://other.invalid",expect=403)
        h,_=req("/api/virtual-office/redeem",form=params,from_origin="null",fetch_site="same-origin",expect=303)
        managed=h["Set-Cookie"].split(";")[0]
        assert "HttpOnly" in h["Set-Cookie"] and "Max-Age=2592000" in h["Set-Cookie"]
        req("/api/virtual-office/redeem",form=params,expect=403)
        _,body=req("/virtual-office",managed);assert b"Welcome to Prime 1, Fictional" in body and b"does not establish a signature" in body
        req(resource,managed)
        req("/api/agent-docs?f=independent-contractor-agreement&office=1",managed,expect=403)
        req(signature,managed,expect=403)
        managed_token=managed.split("=",1)[1]
        req("/api/agent-docs?f=mortgage-financing&t="+urllib.parse.quote(managed_token),expect=403)
        h,_=req("/api/virtual-office?t="+urllib.parse.quote(managed_token),expect=303)
        assert "invalid=1" in h["Location"] and not h.get("Set-Cookie")
        req(route,managed,expect=403)
        # The synthetic staging profile is deliberately supported by Listing Studio.
        req("/api/listing-studio",managed)
        req(route,broker,form=form("suspend",2),expect=409) # redemption increments version
        req(route,broker,form=form("suspend",3),expect=303)
        req(resource,managed,expect=403);req(resource,cookie,expect=403);req(resource,second_cookie)
        req("/api/listing-studio",managed,expect=401)
        _,body=req(route,broker,form=form("issue",4));path,params=invitation(body)
        h,_=req("/api/virtual-office/redeem",form=params,expect=303);new=h["Set-Cookie"].split(";")[0]
        req(resource,new);req(resource,managed,expect=403)
        req(route,broker,form=form("revoke",6),expect=303)
        req(resource,new,expect=403);req(resource,managed,expect=403);req(resource,cookie,expect=403);req(resource,second_cookie)
        _,body=req(route+"?id="+identifier,broker);assert b"Revoked" in body and b"Access audit (7)" in body
        assert not (Path(tmp)/"outbox").exists() or not list((Path(tmp)/"outbox").iterdir())
        print("PASS broker-only register; CSRF and identity protection; null Origin native form security metadata; legacy preservation; historical record-only action; stale version rejection; one-time invite; 30-day managed cookie; restricted records; advisor isolation; suspension, reissue, revocation and append-only audit; no external activity.")
    finally:
        proc.terminate();proc.wait(timeout=10)
        for f in created:f.unlink()
