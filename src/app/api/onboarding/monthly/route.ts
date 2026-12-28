import { NextResponse } from "next/server";
import { z } from "zod";
import { readRecruitingAgent } from "@/lib/advisor-access/store";
import { integratedBillingEnabled } from "@/lib/recruiting/integrated-billing-config";
import { monthlyPayment } from "@/lib/recruiting/integrated-billing";
import { billingResponse } from "@/lib/recruiting/billing-response";
const Body=z.object({t:z.string().max(6000),consent:z.boolean().optional(),poll:z.boolean().optional()});
export async function POST(req:Request){
 if(!integratedBillingEnabled())return NextResponse.json({ok:false,error:"Monthly billing is not enabled."},{status:409});
 const body=Body.safeParse(await req.json().catch(()=>null));
 if(!body.success)return NextResponse.json({ok:false,error:"Invalid request."},{status:400});
 const t=await readRecruitingAgent(body.data.t,["affiliated"]);
 if(!t)return NextResponse.json({ok:false,error:"Broker confirmed affiliation required."},{status:403});
 try{return billingResponse(await monthlyPayment(t,body.data.consent===true,body.data.poll===true),body.data.t);}
 catch{return NextResponse.json({ok:false,error:"Billing temporarily unavailable. Do not pay again until reconciled."},{status:503});}
}
