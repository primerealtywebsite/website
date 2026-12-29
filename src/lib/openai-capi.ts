import "server-only";
import { buildCamLeadEvent } from "@/lib/openai-cam-attribution";

/** Server-only; no names, contact info, documents, financial details, IP or user agent. */
export async function sendOpenAiCamLead(input: Parameters<typeof buildCamLeadEvent>[0]) {
  if (process.env.OPENAI_CAM_CONVERSIONS_ENABLED !== "true" ||
      process.env.NEXT_PUBLIC_OPENAI_CAM_MEASUREMENT !== "true" ||
      !process.env.PRIVACY_POLICY_OPENAI_EFFECTIVE_DATE) return { skipped: true };
  const pixelId = process.env.OPENAI_CONVERSIONS_PIXEL_ID;
  const apiKey = process.env.OPENAI_CONVERSIONS_API_KEY;
  if (!pixelId || !apiKey) return { skipped: true };
  const event = buildCamLeadEvent(input);
  if (!event) return { skipped: true };
  // Validation-only unless deliberately changed after a successful validation.
  const validateOnly = process.env.OPENAI_CAM_CONVERSIONS_VALIDATE_ONLY !== "false";
  try {
    const response = await fetch(`https://bzr.openai.com/v1/events?pid=${encodeURIComponent(pixelId)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ validate_only: validateOnly, events: [event] }),
      signal: AbortSignal.timeout(1500),
      cache: "no-store",
    });
    // Do not log payloads, response bodies, click references or credentials.
    if (!response.ok) console.warn("[openai-capi] conversion not accepted", response.status);
    return { ok: response.ok, status: response.status, validateOnly };
  } catch {
    // Measurement cannot cause a successful proposal request to fail.
    console.warn("[openai-capi] measurement unavailable");
    return { ok: false, validateOnly };
  }
}
