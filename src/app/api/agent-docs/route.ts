import { connection } from "next/server";
import { cookies } from "next/headers";
import { fileFor, handbookReviewReady, isPacketSlug, isReviewSlug, readDocFile, packetVersionFor, ACTIVE_PACKET_VERSION, ACTIVE_RESOURCE_VERSION, packetReleasePending, documentHash, PACKET_DOCS } from "@/lib/onboarding-docs";
import { readOfficeAgent, readRecruitingAgent } from "@/lib/advisor-access/store";
import { brokerAuthenticated } from "@/lib/listing-studio/auth";

/**
 * /api/agent-docs?f=<review-slug>               public review copies (nothing broker-signed)
 * /api/agent-docs?f=<packet-slug>&t=<token>     packet, ONLY with an approved-or-later applicant link
 * Links issued by the old workflow (before broker approval existed) no longer open anything.
 */
export async function GET(req: Request) {
  await connection();
  const u = new URL(req.url);
  const f = u.searchParams.get("f");
  const deny = (msg: string, status = 403) =>
    new Response(msg, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" } });

  let allowed = false;
  let version = ACTIVE_PACKET_VERSION;
  let expectedHash: string | undefined;
  if (u.searchParams.get("broker") === "1") {
    if (!isPacketSlug(f) || !(await brokerAuthenticated())) return deny("Verified broker access required.");
    const doc = PACKET_DOCS.find(d => d.slug === f);
    if (u.searchParams.get("current") === "1" && doc?.sign) return deny("Current brokerage resources exclude signature packet documents.", 400);
    allowed = true;
    version = doc?.sign ? ACTIVE_PACKET_VERSION : ACTIVE_RESOURCE_VERSION;
  }
  else if (isReviewSlug(f)) allowed = !packetReleasePending();
  else if (f === "review-handbook") allowed = handbookReviewReady();
  else if (isPacketSlug(f)) {
    const office = u.searchParams.get("office") === "1";
    const tok = office ? await readOfficeAgent((await cookies()).get("p1_vo")?.value) : await readRecruitingAgent(u.searchParams.get("t"), ["approved", "signed", "paid", "affiliated"]);
    const pinned = tok && (tok.voGeneration ? ACTIVE_RESOURCE_VERSION : packetVersionFor(tok));
    if (tok && pinned && !(tok.st === "approved" && packetReleasePending())) {
      allowed = true;
      version = pinned;
      const doc = PACKET_DOCS.find(d => d.slug === f);
      if (tok.voGeneration && (doc?.sign || u.searchParams.get("current") !== "1")) return deny("Managed access includes current reference resources only. Contact the broker for executed records.");
      if (u.searchParams.get("current") === "1") {
        if (doc?.sign || tok.st !== "affiliated") return deny("Current brokerage resources require active affiliation.");
        version = ACTIVE_RESOURCE_VERSION;
      }
      if (doc?.sign && tok.sig?.docs) {
        expectedHash = tok.sig.docs.find(x => x.title === doc.title)?.sha256;
        if (!expectedHash) return deny("Document signature record unavailable. Contact the broker.", 409);
      }
    }
  }
  else return deny("Not found", 404);

  if (!allowed) {
    return deny(
      "This document is not available from this link. Prime 1 issues the agreement packet only after the broker approves an application. Review copies are on https://www.prime1realty.net/join#materials.",
    );
  }
  const meta = fileFor(f!, version)!;
  const file = await readDocFile(meta.file).catch(() => null);
  if (!file) return deny("The document is temporarily unavailable. Contact the broker.", 503);
  if (expectedHash && documentHash(file) !== expectedHash)
    return deny("Document integrity could not be verified. Contact the broker.", 409);
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${meta.name.replace(/[^\x20-\x7e]/g, "")}"`,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
