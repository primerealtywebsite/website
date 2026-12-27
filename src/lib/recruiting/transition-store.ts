import "server-only";
import { write, hash, studioMode } from "@/lib/listing-studio/store";
import type { AgentToken } from "./token";

/** Atomic, private, per-applicant transition reservation. If saving the subsequent
 * audit event fails, leave the reservation in place for broker reconciliation;
 * never create a duplicate or issue a new access link.
 */
export async function reserveTransition(tok: AgentToken, stage: "paid" | "affiliated") {
  if (!tok.approvalId || !tok.packetVersion || !["local", "blob"].includes(studioMode())) return false;
  try {
    await write("recruit_transition_" + stage + "_" + hash(tok.a.id), {
      version: 1, applicantId: tok.a.id, approvalId: tok.approvalId, packetVersion: tok.packetVersion, stage,
      reservedAt: new Date().toISOString(),
    }, 0);
    return true;
  } catch { return false; }
}
