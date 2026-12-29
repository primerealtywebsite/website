import { sendOpenAiCamLead } from "@/lib/openai-capi";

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
  // The actual production transport is exercised under an explicit validation-only flag.
  const result = await sendOpenAiCamLead({
    pageUrl: "https://www.prime1realty.net/property_management?utm_source=chatgpt&utm_medium=paid&utm_campaign=tampabay_cam_test",
    clickReference: "prime1_preview_synthetic_reference",
    consent: true,
    officeReceived: true,
    eventId: crypto.randomUUID(),
    timestampMs: Date.now(),
  });
  return Response.json({
    test: "synthetic CAM lead payload",
    validationOnly: "validateOnly" in result ? result.validateOnly : true,
    accepted: "ok" in result && result.ok === true,
    apiStatus: "status" in result ? result.status : null,
    skipped: "skipped" in result && result.skipped === true,
    proposalSent: false,
    emailSent: false,
  }, { headers });
}
