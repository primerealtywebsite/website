import { z } from "zod";
import { brokerAuthenticated } from "@/lib/listing-studio/auth";
import { accessRecords, changeAccess } from "@/lib/advisor-access/store";
import { dashboard, page } from "@/lib/advisor-access/dashboard";
import { escapeHtml as esc, confirmedFormOrigin, privateHeaders } from "@/lib/advisor-access/http";
import { readPipeline, pipelineMode } from "@/lib/recruiting/pipeline-store";
import { applicantId } from "@/lib/recruiting/token";
import { StudioError } from "@/lib/listing-studio/store";
import { validId } from "@/lib/recruiting/pipeline-model";
const deny=()=>page("Broker access required","<h1>Broker access required</h1><p><a href='/virtual-office'>Sign into your broker workspace</a>.</p>",403);
export async function GET(req:Request){
 if(!await brokerAuthenticated())return deny();
 try{
  const selected=new URL(req.url).searchParams.get("id")||"";
  if(selected&&selected!=="new"&&!validId(selected))return page("Invalid identity","<h1>Invalid record identifier</h1>",400);
  const [records,pipeline]=await Promise.all([accessRecords(),readPipeline()]);
  return dashboard(records,pipeline,selected);
 }catch{return page("Register unavailable","<h1>Advisor register unavailable</h1><p>No incomplete record count will be displayed.</p>",503);}
}
const schema=z.object({
 id:z.string().max(12),expected:z.coerce.number().int().min(0),first:z.string().trim().min(1).max(80),last:z.string().trim().min(1).max(80),
 email:z.string().trim().email().max(160).transform(s=>s.toLowerCase()),license:z.string().trim().max(80),track:z.enum(["residential","commercial","both"]),
 historicalStage:z.enum(["Unknown","Application received","Affiliation reported","Records verified"]),evidence:z.string().trim().min(5).max(500),note:z.string().trim().min(5).max(500),
 action:z.enum(["record","issue","suspend","revoke"]),verified:z.literal("yes").optional(),confirm:z.literal("yes")
});
export async function POST(req:Request){
 if(!await brokerAuthenticated())return deny();
 const origin=confirmedFormOrigin(req);
 if(!origin)return page("Same-origin confirmation required","<h1>Same-origin confirmation required</h1><p>Return to the advisor register and submit from its own page.</p>",403);
 if(!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded"))return page("Invalid request","<h1>Use the broker confirmation form.</h1>",400);
 const form=await req.formData().catch(()=>null);
 if(!form)return page("Invalid request","<h1>Form unavailable</h1>",400);
 const parsed=schema.safeParse(Object.fromEntries(form));
 if(!parsed.success)return page("Incomplete confirmation","<h1>Identity, evidence, action and confirmation are required.</h1><p><a href='/broker-office/advisors'>Return to register</a></p>",400);
 const {id:requested,email,first,last,license,track,expected,action,historicalStage,evidence,note,verified}=parsed.data;
 const id=applicantId(email);
 if(requested&&requested!==id)return page("Identity mismatch","<h1>Original applicant email does not match this record.</h1>",409);
 try{
  if(pipelineMode()==="disabled")throw new StudioError(503,"Recruiting ledger unavailable; do not change records until reconciled.");
  {
   const rows=await readPipeline();
   const clash=rows.find(r=>r.id===id&&r.email&&r.email!==email);
   if(clash)throw new StudioError(409,"Recruiting identity conflict; investigate before continuing.");
  }
  const result=await changeAccess({applicant:{id,first,last,email,license,track,phone:"",licenseType:""},expected,action,historicalStage,evidence,note,verified:verified==="yes"});
  if(!result.invitation)return new Response(null,{status:303,headers:{...privateHeaders,Location:"/broker-office/advisors?id="+id}});
  const link=origin+"/api/virtual-office/redeem?id="+encodeURIComponent(id)+"&invite="+encodeURIComponent(result.invitation);
  return page("Invitation prepared",`<h1>One-time invitation prepared</h1><p>For ${esc(email)} only. No email has been sent. Earlier access is invalidated.</p><div class="panel"><label>Private invitation — copy for verified direct delivery<input readonly value="${esc(link)}"></label><p>Expires in 24 hours. It can be redeemed once; do not forward or share with administration. Do not open the link yourself.</p></div><p><a href="/broker-office/advisors?id=${esc(id)}">Return to advisor record</a></p>`);
 }catch(e){return page("Action not completed",`<h1>Action not completed</h1><p>${esc(e instanceof StudioError?e.message:"Private record unavailable. Check the register before retrying.")}</p><a href="/broker-office/advisors">Return to register</a>`,e instanceof StudioError?e.status:503);}
}
