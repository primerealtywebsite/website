/** Recruiting status is an operational projection, not authorization to sign, charge or affiliate. */
export const PIPELINE_STATUSES = ["Incomplete", "Pending broker review", "More information requested", "Approved - awaiting signature", "Declined", "Signed - awaiting payment", "Payment failed", "Paid - license transfer in progress", "Affiliated - Virtual Office active"] as const;
export type PipelineStatus = typeof PIPELINE_STATUSES[number];
export type PipelineInput = {id:string; status:PipelineStatus; name?:string; email?:string; detail?:Record<string,unknown>};
export type PipelineEvent = {eventId:string; at:string; id:string; status:PipelineStatus; name?:string; email?:string; detail:Record<string,string>};
export type PipelineRecord = {id:string;name:string;email:string;status:PipelineStatus;updated:string;detail:Record<string,string>;eventCount:number;exceptions:number;history:PipelineEvent[]};
const keys = ['phone','license','licenseStatus','track','closings','commercial','listingExperience','pipelineSummary','brokerage','markets','association','affiliationDate','flags','fit','heardFrom','referredBy','source','campaign','speakRequest','infoRequest','infoResponse','packetVersion','dbpr','verificationSource','disciplineReviewed','decidedAt','approvalId','billingNew','reviewedDigest','acknowledgments','electronicConsent','signedAt','signedName','initials','ip','userAgent','docs','paymentRequestedAt','payment','paidAt','paymentError','affiliatedAt'] as const;
export const validId = (id:string) => /^P1-[A-Z0-9]{6}$/.test(id);
export function sanitizeDetail(input:Record<string,unknown> = {}) {const out:Record<string,string>={};for(const k of keys){const v=input[k];if(typeof v==='string')out[k]=v.slice(0,6000)}return out}
const phase:Record<PipelineStatus,number>={Incomplete:0,'Pending broker review':1,'More information requested':1,'Approved - awaiting signature':2,Declined:2,'Signed - awaiting payment':3,'Payment failed':3,'Paid - license transfer in progress':4,'Affiliated - Virtual Office active':5};
export function projectPipeline(events:PipelineEvent[]):PipelineRecord[]{
 const records=new Map<string,PipelineRecord>();
 for(const e of [...events].sort((a,b)=>a.at.localeCompare(b.at)||a.eventId.localeCompare(b.eventId))){
  let r=records.get(e.id);if(!r){r={id:e.id,name:e.name||'',email:e.email||'',status:e.status,updated:e.at,detail:{...e.detail},eventCount:1,exceptions:0,history:[e]};records.set(e.id,r);continue}
  r.eventCount++;r.updated=e.at;r.history.push(e);
  const late=phase[e.status]<phase[r.status] || (r.status==='Declined'&&e.status!=='Approved - awaiting signature'&&e.status!=='Declined');
  const conflictingDecision=r.status==='Approved - awaiting signature'&&e.status==='Declined';
  if(late||conflictingDecision){r.exceptions++;if(!conflictingDecision)continue}
  r.name=e.name||r.name;r.email=e.email||r.email;r.status=e.status;r.detail={...r.detail,...e.detail};
 }
 return [...records.values()].sort((a,b)=>b.updated.localeCompare(a.updated)||a.id.localeCompare(b.id));
}
