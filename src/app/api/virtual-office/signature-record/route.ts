import { connection } from "next/server";
import { cookies } from "next/headers";
import { readOfficeAgent } from "@/lib/advisor-access/store";
import { packetVersionFor } from "@/lib/onboarding-docs";

export async function GET(req: Request) {
  await connection();
  const headers = {"Cache-Control":"private, no-store", "Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff"};
  // No supplied record ID, blob key, token, or path can select another advisor.
  if (new URL(req.url).search) return new Response("Record selection is not permitted.",{status:400,headers});
  const t=await readOfficeAgent((await cookies()).get("p1_vo")?.value);
  if(!t || !t.sig) return new Response("Signature record unavailable.",{status:403,headers});
  return Response.json({
    record:t.a.id, name:t.sig.name, signedAt:t.sig.at, packetVersion:packetVersionFor(t),
    documents:t.sig.docs ?? [], note:"Recorded signature evidence only; not an executed PDF. Contact the Broker for the individually executed copies."
  },{headers:{...headers,"Content-Disposition":"attachment; filename=prime1-signature-record.json"}});
}
