"""Loopback-only browser-equivalent integration for broker and synthetic advisor access.
Run after npm run build:webpack. No real accounts, vendor calls or production keys."""
import base64, hashlib, hmac, json, os, secrets, subprocess, tempfile, time
import urllib.request, urllib.error, urllib.parse
from pathlib import Path

root = Path.cwd()
port = 39281
origin = f"http://127.0.0.1:{port}"
secret = secrets.token_hex(32)
enc = lambda data: base64.urlsafe_b64encode(data).decode().rstrip("=")

def agent(id):
    now = int(time.time())
    applicant = dict(id=id, first="QA", last=id, email=id.lower()+"@example.invalid",
                     phone="5550100", license="FIXTURE", licenseType="Test", track="residential")
    data = dict(k="agent", st="affiliated", a=applicant, iat=now, exp=now+3600,
                packetVersion="2026.12.27-R3", aff=dict(at="2026-12-27T12:00:00Z"))
    body = enc(json.dumps(data, separators=(",", ":")).encode())
    return body+"."+enc(hmac.new(secret.encode(), ("p1r:"+body).encode(), hashlib.sha256).digest())

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

opener = urllib.request.build_opener(NoRedirect())
def request(path, cookie=None, obj=None, form=None, expected=200, origin_header=origin):
    headers = {"User-Agent":"Prime1-local-regression"}
    if cookie: headers["Cookie"] = cookie
    data = None
    if obj is not None:
        headers.update({"Content-Type":"application/json", "Origin":origin_header})
        data = json.dumps(obj).encode()
    if form is not None:
        headers.update({"Content-Type":"application/x-www-form-urlencoded", "Origin":origin_header})
        data = urllib.parse.urlencode(form).encode()
    r = urllib.request.Request(origin+path, headers=headers, data=data)
    try:
        with opener.open(r, timeout=25) as response:
            status, head, content = response.status, response.headers, response.read()
    except urllib.error.HTTPError as e:
        status, head, content = e.code, e.headers, e.read()
    assert status == expected, (path, status, expected, content[:300])
    return head, content

docs = ["independent-contractor-agreement", "independent-contractor-handbook", "onboarding-checklist",
        "brokerage-procedures-support", "agent-training-resources", "transaction-submission-workflow",
        "title-closing-companies", "mortgage-financing", "legal-resources", "property-service-vendors"]
created = []
with tempfile.TemporaryDirectory() as temp:
    env = {k:v for k,v in os.environ.items() if not k.startswith(("VERCEL","STRIPE","RESEND","LISTING_STUDIO","RECRUITING","GOOGLE_SHEETS","LEAD_","META_","PAYMENT_","ONBOARDING_PAYMENT","EMAIL_OUTBOX","AGENT_DOCS","CRM_","REVOKED_APPLICANTS"))}
    env.update(NEXT_TELEMETRY_DISABLED="1", IDX_PROXY="off", PRIME1_DOCUMENT_RELEASE="2026.12.27-R3",
               RECRUITING_SECRET=secret, RECRUITING_PIPELINE_MODE="local",
               RECRUITING_PIPELINE_LOCAL_DIR=temp+"/ledger", RECRUITING_PIPELINE_KEY=secrets.token_hex(32),
               EMAIL_OUTBOX=temp+"/outbox", LISTING_STUDIO_MODE="local",
               LISTING_STUDIO_LOCAL_DIR=temp+"/studio", LISTING_STUDIO_TEST_OUTBOX=temp+"/code",
               LISTING_STUDIO_KEY=secrets.token_hex(32))
    fixture_dir = root/"private/onboarding/versions/2026.12.27-R3"
    fixture_dir.mkdir(parents=True, exist_ok=True)
    for slug in docs:
        doc = fixture_dir/(slug+".pdf")
        if not doc.exists():
            doc.write_bytes(("%PDF-1.4\nFICTIONAL QA ONLY: "+slug+"\n%%EOF\n").encode())
            created.append(doc)
    proc = subprocess.Popen(["node","node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",str(port)],
                            env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try:
                request("/virtual-office"); break
            except (OSError, urllib.error.URLError): time.sleep(.5)
        else:
            raise RuntimeError("Loopback server unavailable")
        anon_h, anon = request("/virtual-office")
        assert b"Broker access" in anon and b"Lost your link" in anon
        assert b"Broker of Record access" not in anon
        request("/api/agent-docs?f=mortgage-financing&broker=1&current=1", expected=403)
        request("/broker-office/recruiting", expected=403)
        agent_cookie = "p1_vo="+agent("P1-TEST01")
        _, agent_view = request("/virtual-office", agent_cookie)
        assert b"Welcome to Prime 1, QA" in agent_view and b"Mortgage &amp; Financing Partners" in agent_view
        assert b"Broker of Record access" not in agent_view
        request("/api/agent-docs?f=mortgage-financing&broker=1&current=1", agent_cookie, expected=403)
        request("/broker-office/recruiting", agent_cookie, expected=403)
        request("/api/agent-docs?f=mortgage-financing&office=1&current=1", agent_cookie)
        request("/api/listing-studio", obj={"action":"requestBrokerCode"})
        code = Path(temp+"/code/broker-code.txt").read_text()
        h,_ = request("/api/listing-studio", obj={"action":"verifyBrokerCode","code":code})
        broker_cookie = h["Set-Cookie"].split(";")[0]
        assert broker_cookie.startswith("p1_listing_broker=") and "HttpOnly" in h["Set-Cookie"]
        request("/api/listing-studio", obj={"action":"verifyBrokerCode","code":code}, expected=401)
        h, broker_view = request("/virtual-office", broker_cookie)
        assert b"Broker of Record access" in broker_view and b"Recruiting Desk" in broker_view
        assert b"Welcome to Prime 1, QA" not in broker_view
        assert "no-store" in h["Cache-Control"]
        for slug in docs:
            h, content = request("/api/agent-docs?f="+slug+"&broker=1", broker_cookie)
            assert h["Content-Type"] == "application/pdf" and "no-store" in h["Cache-Control"]
        request("/api/agent-docs?f=independent-contractor-agreement&broker=1&current=1", broker_cookie, expected=400)
        request("/api/virtual-office/signature-record", broker_cookie, expected=403)
        request("/broker-office/recruiting", broker_cookie)
        request("/api/virtual-office/sign-out", broker_cookie, form={"role":"broker"}, origin_header="https://other.invalid", expected=403)
        h,_ = request("/api/virtual-office/sign-out", broker_cookie, form={"role":"broker"}, expected=303)
        assert "p1_listing_broker=" in h["Set-Cookie"] and "Max-Age=0" in h["Set-Cookie"] and "p1_vo=" not in h["Set-Cookie"]
        h,_ = request("/api/virtual-office/sign-out", agent_cookie, form={"role":"agent"}, expected=303)
        assert "p1_vo=" in h["Set-Cookie"] and "Max-Age=0" in h["Set-Cookie"] and "p1_listing_broker=" not in h["Set-Cookie"]
        print("PASS anonymous and fictional advisor isolation; verified broker login and one-time challenge; current 10-document resource access; private cache control; independent sign-out; recruiting desk; no external activity.")
    finally:
        proc.terminate(); proc.wait(timeout=10)
        for doc in created: doc.unlink()
