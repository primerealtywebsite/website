import { NextResponse } from "next/server";
import { integratedBillingEnabled, billingWebhookSecret } from "@/lib/recruiting/integrated-billing-config";
import { verifyWebhook } from "@/lib/recruiting/billing-policy";
import { billingWebhook } from "@/lib/recruiting/integrated-billing";
export async function POST(req:Request){
 const secret=billingWebhookSecret();
 if(!integratedBillingEnabled()||!secret)return NextResponse.json({ok:false},{status:404});
 const raw=await req.text(),signature=req.headers.get("stripe-signature")??"";
 try{verifyWebhook(raw,signature,secret);}catch{return NextResponse.json({ok:false},{status:400});}
 try{const result=await billingWebhook(raw,signature);return NextResponse.json({ok:true,action:result.action});}
 catch{return NextResponse.json({ok:false},{status:503});}
}
