import { buildCamLeadEvent } from "@/lib/openai-cam-attribution";

const approvedBranch = "chatgpt-cam-conversion-qa";
const headers = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": "default-src 'none'; form-action 'self'; frame-ancestors 'none'",
};

function isolatedValidationAllowed() {
  return process.env.VERCEL_ENV === "preview" &&
    process.env.VERCEL_GIT_COMMIT_REF === approvedBranch &&
    process.env.OPENAI_CAM_CONVERSIONS_VALIDATE_ONLY === "true";
}

export async function GET() {
  if (!isolatedValidationAllowed()) return new Response("Not found", { status: 404, headers });
  return new Response(
    '<!doctype html><html lang="en"><meta charset="utf-8"><title>Prime 1 CAM Preview Validation</title><h1>Prime 1 CAM Preview Validation</h1><p>Protected QA branch only. This uses synthetic data, sends no proposal or email, and cannot save a conversion.</p><form method="post"><button type="submit">Run validation-only connection test</button></form></html>',
    { headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } }
  );
}

export async function POST(request: Request) {
  if (!isolatedValidationAllowed()) return new Response("Not found", { status: 404, headers });
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return new Response("Invalid test origin", { status: 403, headers });
  }
  // Synthetic payload only: no prospect, no proposal submission or email.
  // Diagnostic uses the exact reviewed endpoint and payload with a bounded eight-second timeout.
  const event = buildCamLeadEvent({
    pageUrl: "https://www.prime1realty.net/property_management?utm_source=chatgpt&utm_medium=paid&utm_campaign=tampabay_cam_test",
    clickReference: "prime1_preview_synthetic_reference",
    consent: true,
    officeReceived: true,
    eventId: crypto.randomUUID(),
    timestampMs: Date.now(),
  });
  const pixelId = process.env.OPENAI_CONVERSIONS_PIXEL_ID;
  const apiKey = process.env.OPENAI_CONVERSIONS_API_KEY;
  if (!event || !pixelId || !apiKey) {
    return Response.json({ validationOnly: true, accepted: false, configurationPresent: false, proposalSent: false, emailSent: false }, { headers });
  }
  const started = Date.now();
  let status: number | null = null;
  let issue: string | null = null;
  try {
    const response = await fetch(`https://bzr.openai.com/v1/events?pid=${encodeURIComponent(pixelId)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ validate_only: true, events: [event] }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    status = response.status;
  } catch (error) {
    // Report only a narrow category, never an exception message, key, endpoint query or payload.
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) issue = "timeout";
    else if (error instanceof Error && error.cause && typeof error.cause === "object" && "code" in error.cause) {
      const code = error.cause.code;
      const safeCodes = ["ENOTFOUND", "EAI_AGAIN", "ECONNRESET", "ECONNREFUSED", "ETIMEDOUT", "UND_ERR_CONNECT_TIMEOUT", "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "CERT_HAS_EXPIRED", "SELF_SIGNED_CERT_IN_CHAIN"];
      issue = typeof code === "string" && safeCodes.includes(code) ? code : "connection failed";
    } else issue = "connection failed";
  }
  return Response.json({
    test: "synthetic CAM lead validation diagnostic",
    validationOnly: true,
    accepted: status !== null && status >= 200 && status < 300,
    apiStatus: status,
    issue,
    durationMs: Date.now() - started,
    proposalSent: false,
    emailSent: false,
  }, { headers });
}
