import type { AgentToken } from "@/lib/recruiting/token";

/** Separate release switch and broker maintained allowlist. It never grants vendor access. */
export function commercialWorkspaceAllowed(token: AgentToken | null): boolean {
  if (process.env.COMMERCIAL_WORKSPACE_ACTIVATED !== "true" || !token || token.st !== "affiliated" || !token.aff?.at) return false;
  if (token.a.track !== "commercial" && token.a.track !== "both") return false;
  const allowed = new Set((process.env.COMMERCIAL_WORKSPACE_ADVISORS || "").split(",").map(v => v.trim().toUpperCase()).filter(Boolean));
  return allowed.has(token.a.id.toUpperCase());
}
