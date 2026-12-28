import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { RETURN_COOKIE } from "@/lib/recruiting/billing-response";
import { integratedBillingEnabled, billingOrigin } from "@/lib/recruiting/integrated-billing-config";
import { readRecruitingAgent } from "@/lib/advisor-access/store";
import { onboardingPayment, monthlyPayment } from "@/lib/recruiting/integrated-billing";
export async function GET(req:Request){
 const origin=new URL(req.url).origin;
 const token=(await cookies()).get(RETURN_COOKIE)?.value??"";
 const t=await readRecruitingAgent(token,["signed","affiliated"]);
 let result:{action:string;t?:string}={action:"review"};
 if(t&&integratedBillingEnabled()&&origin===billingOrigin()){
  try{result=t.st==="signed"?await onboardingPayment(t,true):await monthlyPayment(t,false,true);}catch{/* remain in review; never create one more checkout */}
 }
 const url=new URL("/join/onboarding",origin);
 if(t)url.searchParams.set("t",result.t??token);
 url.searchParams.set("billing",result.action);
 const response=NextResponse.redirect(url,303);
 response.headers.set("Cache-Control","private, no-store");
 response.headers.set("Referrer-Policy","no-referrer");
 return response;
}
