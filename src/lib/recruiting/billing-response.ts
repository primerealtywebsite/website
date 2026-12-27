import "server-only";
import { NextResponse } from "next/server";
export const RETURN_COOKIE="p1_billing_return";
export function billingResponse(result:{action:string;url?:string;t?:string}, token:string) {
 const body=result.action==="checkout"?{ok:true,url:result.url}:result.action==="complete"?{ok:true,complete:true,t:result.t}:result.action==="wait"?{ok:true,pending:true,error:"Payment processing. No additional payment is required. Check status again later."}:{ok:false,error:"Billing requires broker review. Do not submit another payment."};
 const response=NextResponse.json(body,{status:body.ok?200:409});
 response.headers.set("Cache-Control","private, no-store");
 response.headers.set("Referrer-Policy","no-referrer");
 if(result.action==="checkout")response.cookies.set(RETURN_COOKIE,token,{httpOnly:true,secure:true,sameSite:"lax",path:"/api/onboarding/billing-return",maxAge:86400*7});
 return response;
}
