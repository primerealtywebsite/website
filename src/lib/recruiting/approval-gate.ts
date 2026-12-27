import "server-only";
import { readPipeline } from "./pipeline-store";
import type { AgentToken } from "./token";
import { DBPR_LICENSE_SEARCH } from "@/config/dbpr";

const decisions = new Set(["Approved - awaiting signature", "Declined", "More information requested", "Pending broker review"]);

/** New packet authorization rests on the exact private broker decision, never on a token alone. */
export async function verifiedApproval(tok: AgentToken, step: "sign" | "pay" | "affiliate" | "monthly"): Promise<boolean> {
  if (!tok.approvalId || !tok.packetVersion) return false;
  try {
    const row = (await readPipeline()).find(r=> r.id === tok.a.id && r.email.toLowerCase() === tok.a.email.toLowerCase());
    if (!row) return false;
    const latest = [...row.history].reverse().find(e => decisions.has(e.status));
    if (!latest || latest.status !== "Approved - awaiting signature" || latest.email !== tok.a.email.toLowerCase() ||
        latest.detail.approvalId !== tok.approvalId || latest.detail.packetVersion !== tok.packetVersion ||
        latest.detail.dbpr !== "Current, Active" || latest.detail.disciplineReviewed !== "Yes" ||
        latest.detail.verificationSource !== DBPR_LICENSE_SEARCH) return false;
    if (step === "sign") return row.status === "Approved - awaiting signature";
    if (!tok.sig || !(step === "monthly" ? row.status === "Affiliated - Virtual Office active" : step === "affiliate" ? row.status === "Paid - license transfer in progress" : ["Signed - awaiting payment","Payment failed"].includes(row.status))) return false;
    const signature = [...row.history].reverse().find(e=>e.status === "Signed - awaiting payment" && !!e.detail.signedAt);
    const signed = !!signature && signature.detail.approvalId === tok.approvalId &&
      signature.email === tok.a.email.toLowerCase() && signature.detail.packetVersion === tok.packetVersion &&
      signature.detail.signedAt === tok.sig.at && signature.detail.signedName === tok.sig.name &&
      signature.detail.docs === tok.sig.docs?.map(h=>`${h.title}:${h.sha256}`).join(" | ") &&
      signature.detail.electronicConsent === "Yes";
    if (!signed || (step !== "affiliate" && step !== "monthly")) return signed;
    const paid = [...row.history].reverse().find(e=> e.status === "Paid - license transfer in progress" && !!e.detail.paidAt);
    const paymentMatches = !!tok.pay && !!paid && paid.email === tok.a.email.toLowerCase() &&
      paid.detail.approvalId === tok.approvalId && paid.detail.packetVersion === tok.packetVersion &&
      paid.detail.paidAt === tok.pay.at && paid.detail.payment === `${tok.pay.mode}:${tok.pay.ref}`;
    if (!paymentMatches || step !== "monthly") return paymentMatches;
    const affiliation = [...row.history].reverse().find(e=>e.status==="Affiliated - Virtual Office active");
    return !!tok.aff && !!affiliation && affiliation.email===tok.a.email.toLowerCase() &&
      affiliation.detail.approvalId===tok.approvalId && affiliation.detail.packetVersion===tok.packetVersion &&
      affiliation.detail.affiliatedAt===tok.aff.at && affiliation.detail.payment===paid.detail.payment;
  } catch { return false; }
}

/** An approval is not permission to collect from an existing or previously paid advisor. */
export async function verifiedNewBilling(tok: AgentToken) {
  if (!(await verifiedApproval(tok, "pay"))) return false;
  const rows = await readPipeline().catch(()=>null);
  if (!rows) return false;
  const row = rows.find(r=>r.id===tok.a.id && r.email===tok.a.email.toLowerCase());
  if (!row) return false;
  const decision = [...row.history].reverse().find(e=>decisions.has(e.status));
  return decision?.detail.billingNew==="Yes" && !rows.some(r=>
    (r.id===tok.a.id || r.email===tok.a.email.toLowerCase() || (!!tok.a.license&&r.detail.license===tok.a.license)) &&
    r.history.some(e=>["Paid - license transfer in progress","Affiliated - Virtual Office active"].includes(e.status)));
}
