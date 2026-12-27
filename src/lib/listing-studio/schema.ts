import { z } from "zod";

export const SERVICES = ["Professional photography and twilight imagery","Cinematic property film","Drone photography and film, where permitted","Measured floor plans and 3D tour","Digital property brochure and property page","MLS and permitted syndication","Targeted social media and digital campaigns","Direct broker and luxury network outreach","Catered broker reception or private showcase","Premium signage, subject to restrictions","Editorial, press and international outreach","Qualified private showings"] as const;
const line = (max=240) => z.string().trim().min(1).max(max);
const dollars = z.number().int().min(0).max(1_000_000_000);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(x=>!Number.isNaN(Date.parse(x+"T12:00:00Z"))&&new Date(x+"T12:00:00Z").toISOString().slice(0,10)===x,"Invalid date");
const image=z.string().max(800_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/);
const comp=z.object({address:line(80),status:z.enum(["Sold","Active","Pending"]),date,price:dollars.positive(),sqft:z.number().int().positive().max(1000000),days:z.number().int().min(0).max(5000),difference:line(100),source:line(100)});
export const Draft=z.object({
 seller:line(90), property:line(70), address:line(110), market:line(75), meeting:date, launch:date, firstReview:date, expiration:date,
 price:dollars.positive(), low:dollars.positive(), high:dollars.positive(),
 beds:z.number().int().min(0).max(99), baths:z.number().min(0).max(99), sqft:z.number().int().positive().max(1000000), acreage:z.number().min(0).max(100000), year:z.number().int().min(1600).max(2100),
 story:line(210), sellerPriorities:line(180), distinguishing:line(175), preparation:line(180), fixtures:line(140),
 marketSource:line(100), marketDate:date, competing:z.number().int().min(0).max(100000), sales:z.number().int().min(0).max(100000), medianDays:z.number().int().min(0).max(5000), listRatio:z.number().min(0).max(200),
 comps:z.array(comp).min(3).max(5), pricingRationale:line(220), compVerified:z.boolean(),
 photos:z.array(image).min(2).max(3), photoRights:z.boolean(), propertyVerified:z.boolean(),
 strategy:z.enum(["Full market launch","Restricted initial exposure","Office exclusive subject to MLS rules and seller election"]), buyerFocus:line(160), advertising:line(160), eventPlan:line(150), privateAccess:line(180), signage:line(140), services:z.array(z.enum(SERVICES)).min(1).max(SERVICES.length), reporting:line(140),
 marketingBudget:dollars, marketingScope:line(160), compensationType:z.enum(["Flat dollar amount","Percentage","To be negotiated"]), compensationValue:z.number().min(0).max(1_000_000_000), closingCosts:dollars, mortgagePayoff:dollars, credits:dollars,
 offerTerms:line(150), closingPlan:line(150), handover:line(150), nextAction:line(120),
 sellerAcknowledgment:z.boolean(), noExpenseCommitment:z.boolean()
}).strict().superRefine((d,c)=>{
 if(d.low>d.price||d.price>d.high)c.addIssue({code:"custom",path:["price"],message:"Proposed price must fall within the market range"});
 if(d.meeting>d.launch||d.launch>d.firstReview||d.firstReview>d.expiration)c.addIssue({code:"custom",path:["launch"],message:"Dates must be in chronological order"});
 if(d.marketDate>d.meeting||d.comps.some(x=>x.date>d.meeting))c.addIssue({code:"custom",path:["marketDate"],message:"Evidence date cannot be after the presentation"});
 if(d.compensationType==="Percentage"&&d.compensationValue>100)c.addIssue({code:"custom",path:["compensationValue"],message:"Enter a percentage no greater than 100"});
 if(d.compensationType==="To be negotiated"&&d.compensationValue!==0)c.addIssue({code:"custom",path:["compensationValue"],message:"Enter zero for undecided compensation"});
 if(new Set(d.services).size!==d.services.length)c.addIssue({code:"custom",path:["services"],message:"Duplicate service"});
 if(!d.compVerified||!d.photoRights||!d.propertyVerified||!d.sellerAcknowledgment||!d.noExpenseCommitment)c.addIssue({code:"custom",path:["compVerified"],message:"All verification and scope attestations are required"});
});
export type ListingDraft=z.infer<typeof Draft>;
export type Profile={id:string;name:string;email:string;phone:string;license:string;photo:string|null;bio:string;role:"advisor"|"broker"};
export type ListingStatus="draft"|"submitted"|"returned"|"approved"|"revoked";
export type Audit={at:string;actor:string;action:string;note?:string;revision?:number;digest?:string};
export type RecordData={id:string;version:number;owner:Profile;status:ListingStatus;draft:Partial<ListingDraft>;revision:number;createdAt:string;updatedAt:string;audit:Audit[];approval?:{by:string;at:string;digest:string;revision:number;expenseLimit:number;note:string;verification:string};notification?:{kind:string;state:"queued"|"sent"|"failed";at:string}};
export type Snapshot={id:string;version:number;revision:number;owner:Profile;draft:ListingDraft;digest:string;submittedAt:string};
