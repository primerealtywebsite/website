import { NextResponse } from "next/server";
import { z } from "zod";
import { redeemInvitation } from "@/lib/advisor-access/store";
import { validId } from "@/lib/recruiting/pipeline-model";
import { escapeHtml as esc, confirmedFormOrigin, privateHeaders } from "@/lib/advisor-access/http";
import { page } from "@/lib/advisor-access/dashboard";
const invalid=()=>page("Invitation unavailable","<h1>Invitation unavailable</h1><p>Contact your broker for a verified new invitation.</p>",403,false);
export async function GET(req:Request){
 const u=new URL(req.url),id=u.searchParams.get("id")||"",invitation=u.searchParams.get("invite")||"";
 if(!validId(id)||!/^[A-Za-z0-9_-]{43}$/.test(invitation))return invalid();
 // GET intentionally does not redeem: email scanners and link previews are harmless.
 return page("Open your Virtual Office",`<h1>Activate your Virtual Office on this device</h1><p>Only the intended affiliated advisor should continue. This invitation can be used once.</p><form method="post" action="/api/virtual-office/redeem"><input type="hidden" name="id" value="${esc(id)}"><input type="hidden" name="invite" value="${esc(invitation)}"><button>Activate this device</button></form>`,200,false);
}
export async function POST(req:Request){
 const origin=confirmedFormOrigin(req);
 if(!origin)return invalid();
 const form=await req.formData().catch(()=>null);
 const d=z.object({id:z.string().max(12),invite:z.string().max(43)}).safeParse(form?Object.fromEntries(form):null);
 if(!d.success)return invalid();
 try{
  const token=await redeemInvitation(d.data.id,d.data.invite);
  if(!token)return invalid();
  const res=NextResponse.redirect(new URL("/virtual-office",origin),303);
  for(const [k,v] of Object.entries(privateHeaders))res.headers.set(k,v);
  res.cookies.set("p1_vo",token,{path:"/",httpOnly:true,sameSite:"lax",secure:origin.startsWith("https:"),maxAge:30*86400});
  return res;
 }catch{return page("Invitation not completed","<h1>Invitation could not be completed.</h1><p>Contact the broker before requesting a replacement.</p>",409,false);}
}
