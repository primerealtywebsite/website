/** Exact paid ChatGPT CAM landing page. No tracking on private or other pages. */
const CAM_ORIGIN = "https://www.prime1realty.net";
const CAM_PATH = "/property_management";
const CAM_CAMPAIGN = "tampabay_cam_test";

export function camAdLandingUrl(href: string): URL | null {
  try {
    const u = new URL(href);
    return u.origin === CAM_ORIGIN &&
      (u.pathname === CAM_PATH || u.pathname === `${CAM_PATH}/`) &&
      u.searchParams.get("utm_source") === "chatgpt" &&
      u.searchParams.get("utm_medium") === "paid" &&
      u.searchParams.get("utm_campaign") === CAM_CAMPAIGN
      ? u : null;
  } catch { return null; }
}

/** Preserve the platform's opaque reference, unmodified. Unexpected formats are skipped. */
export function validCamClickReference(value: string): boolean {
  return value.length >= 8 && value.length <= 1024 && /^[A-Za-z0-9._~+\/=-]+$/.test(value);
}

export function getCamClickReference(href: string): string | null {
  const ref = camAdLandingUrl(href)?.searchParams.get("oppref") ?? "";
  return validCamClickReference(ref) ? ref : null;
}

/** Keep OpenAI-specific click IDs out of the ordinary lead notification URL and other server tags. */
export function withoutOpenAiClickReferences(href: string): string {
  const u = camAdLandingUrl(href);
  if (!u) return href;
  u.searchParams.delete("oppref");
  u.searchParams.delete("olref");
  return u.toString();
}

/** Build ONLY the minimal consented, attributable, confirmed-lead payload. */
export function buildCamLeadEvent(input: {
  pageUrl: string;
  clickReference: string;
  consent: boolean;
  officeReceived: boolean;
  eventId: string;
  timestampMs: number;
}) {
  const landing = camAdLandingUrl(input.pageUrl);
  // The existing client creates UUIDs, with a timestamp/random fallback. Do not
  // forward a client-provided ID of any other shape (which could contain PII).
  const validEventId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.eventId)
    || /^\d{13}-[a-z0-9]{1,16}$/.test(input.eventId);
  if (!landing || !input.consent || !input.officeReceived || !validEventId ||
      !validCamClickReference(input.clickReference) || !Number.isSafeInteger(input.timestampMs) || input.timestampMs <= 0) return null;
  return {
    id: `p1-cam-${input.eventId}`,
    type: "lead_created",
    timestamp_ms: input.timestampMs,
    oppref: input.clickReference,
    source_url: `${landing.origin}${landing.pathname}`,
    action_source: "web",
    opt_out: true,
    data: { type: "customer_action" },
  } as const;
}
