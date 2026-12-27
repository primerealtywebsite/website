import {z} from "zod";
import type {Profile,ListingStatus,Audit} from "../listing-studio/schema";
export type {Profile};
export const TEMPLATE_VERSION="commercial-owner-2026-12-27-v1";
export const ASSETS=["Office","Retail","Industrial","Multifamily","Land / development","Hospitality","Mixed use / other"] as const;
export const UNITS=["SF","Units","Keys","Acres"] as const;
export const OBJECTIVES=["Sale","Lease","Sale and lease"] as const;
export const INCOME_BASES=["Not applicable","Historical","Stabilized","Projected"] as const;
export const SERVICES=["Professional photography","Cinematic property film","Aerial imagery where permitted","Floor plans and site plans","Virtual tours","Digital brochure and property page","Offering memorandum","Broker managed Buildout distribution","Targeted broker and investor outreach","Digital and social campaigns","Catered professional reception","Private qualified tours","Premium signage where permitted","Editorial and media outreach"] as const;
const text=(n=240)=>z.string().trim().min(1).max(n);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(x=>!Number.isNaN(Date.parse(x+"T12:00:00Z"))&&new Date(x+"T12:00:00Z").toISOString().slice(0,10)===x,"Invalid calendar date");
const money=z.number().int().min(0).max(1_000_000_000);
const measure=z.number().positive().max(100_000_000).multipleOf(.01);
const rate=z.number().positive().max(1_000_000).multipleOf(.01);
const comp=z.object({kind:z.enum(["Sale","Lease"]),address:text(46),status:z.enum(["Closed","Active","Pending"]),date,amount:rate.or(money.positive()),size:measure,unit:z.enum(UNITS),source:text(42),difference:text(45)}).strict();
const image=z.string().max(800_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/);
export const Base=z.object({
 seller:text(80),property:text(65),address:text(105),market:text(75),asset:z.enum(ASSETS),objective:z.enum(OBJECTIVES),unit:z.enum(UNITS),size:measure,occupied:z.number().min(0).max(100_000_000).multipleOf(.01).optional(),
 meeting:date,launch:date,firstReview:date,expiration:date,story:text(210),sellerPriorities:text(220),assetDetails:text(220),preparation:text(210),diligence:text(220),
 marketSource:text(110),marketDate:date,comps:z.array(comp).min(3).max(8),pricingRationale:text(230),price:money.positive().optional(),low:money.positive().optional(),high:money.positive().optional(),
 incomeBasis:z.enum(INCOME_BASES),incomePeriod:text(100).optional(),incomeSource:text(110).optional(),potential:money.optional(),vacancy:money.optional(),recoveries:money.optional(),expenses:money.optional(),
 leaseSpace:measure.optional(),leaseRate:rate.optional(),leaseDetails:text(220).optional(),leaseBasis:z.enum(["Gross","Modified gross","Net","Other / negotiated"]).optional(),
 photos:z.array(image).min(2).max(3),strategy:z.enum(["Broad authorized exposure","Discreet authorized outreach"]),buyerFocus:text(210),advertising:text(210),eventPlan:text(170),privateAccess:text(190),signage:text(150),reporting:text(180),services:z.array(z.enum(SERVICES)).min(1).max(SERVICES.length),
 marketingBudget:money,marketingScope:text(220),compensationTerms:text(200),
 closingCosts:money.optional(),mortgagePayoff:money.optional(),credits:money.optional(),compensationEstimate:money.optional(),
 offerTerms:text(190),closingPlan:text(190),handover:text(150),nextAction:text(150),
 propertyVerified:z.boolean(),compVerified:z.boolean(),financialVerified:z.boolean(),photoRights:z.boolean(),sellerAcknowledgment:z.boolean(),noExpenseCommitment:z.boolean()
}).strict();
export const Draft=Base.superRefine((d,c)=>{
 const issue=(path:string,message:string)=>c.addIssue({code:"custom",path:[path],message});
 const sale=d.objective!=="Lease",lease=d.objective!=="Sale";
 if(d.occupied!==undefined&&d.occupied>d.size)issue("occupied","Occupied area or count cannot exceed total.");
 if(d.meeting>d.launch||d.launch>d.firstReview||d.firstReview>d.expiration)issue("launch","Dates must be in chronological order.");
 if(d.marketDate>d.meeting||d.comps.some(x=>x.date>d.meeting))issue("marketDate","Evidence date cannot follow the presentation.");
 for(const k of ["Sale","Lease"] as const){const a=d.comps.filter(x=>x.kind===k);if((k==="Sale"?sale:lease)&&a.length<3)issue("comps","Provide at least three verified "+k.toLowerCase()+" comparisons.");if((k==="Sale"?!sale:!lease)&&a.length)issue("comps","Remove comparisons unrelated to the engagement.");if(a.length>4)issue("comps","Use at most four comparisons of each type.");if(a.some(x=>x.unit!==d.unit))issue("comps","Comparable amounts must be expressed on the same size basis as the subject.");if(a.some(x=>k==="Sale"&&!Number.isInteger(x.amount)||k==="Lease"&&x.amount>1_000_000))issue("comps","Use total whole dollars for sales and annual rent per stated unit for leases.");}
 if(sale&&(!d.price||!d.low||!d.high||d.low>d.price||d.price>d.high))issue("price","Enter a positive proposed selling price within the supported range.");
 if(!sale&&(d.price!==undefined||d.low!==undefined||d.high!==undefined||d.compensationEstimate!==undefined||d.closingCosts!==undefined||d.mortgagePayoff!==undefined||d.credits!==undefined))issue("price","Clear sale pricing and sale proceeds fields for a leasing only engagement.");
 if(lease&&(!d.leaseSpace||!d.leaseRate||!d.leaseDetails||!d.leaseBasis||d.leaseSpace>d.size))issue("leaseSpace","Enter available size, annual rate per unit, lease basis and terms. Available size must not exceed total.");
 if(!lease&&(d.leaseSpace!==undefined||d.leaseRate!==undefined||d.leaseDetails!==undefined||d.leaseBasis!==undefined))issue("leaseSpace","Clear proposed leasing terms for a sale only engagement.");
 const values=[d.potential,d.vacancy,d.recoveries,d.expenses];
 if(d.incomeBasis!=="Not applicable"){
   if(!d.incomePeriod||!d.incomeSource||values.some(x=>x===undefined))issue("incomeBasis","Provide the annual income period, source and all four reconciled amounts (zero if verified zero).");
   if(d.vacancy!==undefined&&d.potential!==undefined&&d.vacancy>d.potential)issue("vacancy","Vacancy and credit loss cannot exceed potential rent.");
 }else if(values.some(x=>x!==undefined)||d.incomePeriod!==undefined||d.incomeSource!==undefined)issue("incomeBasis","Clear income analysis fields when not applicable.");
 if(new Set(d.services).size!==d.services.length)issue("services","Duplicate service.");
 if(!d.propertyVerified||!d.compVerified||!d.financialVerified||!d.photoRights||!d.sellerAcknowledgment||!d.noExpenseCommitment)issue("propertyVerified","All six verification and scope attestations are required.");
});
export type CommercialDraft=z.infer<typeof Draft>;
export type RecordData={id:string;version:number;template:string;owner:Profile;status:ListingStatus;draft:Partial<CommercialDraft>;revision:number;createdAt:string;updatedAt:string;audit:Audit[];approval?:{by:string;at:string;digest:string;revision:number;expenseLimit:number;note:string;verification:string};notification?:{kind:string;state:"queued"|"sent"|"failed";at:string}};
export type Snapshot={id:string;version:number;template:string;revision:number;owner:Profile;draft:CommercialDraft;digest:string;submittedAt:string};
export const SALE=(d:CommercialDraft)=>d.objective!=="Lease";
export const LEASE=(d:CommercialDraft)=>d.objective!=="Sale";
export const NOI=(d:CommercialDraft)=>d.incomeBasis==="Not applicable"?null:d.potential!-d.vacancy!+d.recoveries!-d.expenses!;
