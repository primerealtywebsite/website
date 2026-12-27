import "server-only";
import sharp from "sharp";
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {pdfFromJpegs} from "../listing-studio/render";
import {SALE,LEASE,NOI,type CommercialDraft as D,type Profile} from "./schema";
export const PAGE_TITLES=["Commercial property representation","Your objectives and our representation","Your brokerage team","The property at a glance","Asset readiness and document review","Market evidence before pricing","Comparable transaction analysis","Income and operating profile","Income valuation sensitivity","Pricing strategy","Leasing strategy","A tailored positioning strategy","Professional creative production","Offering memorandum and secure materials","Commercial distribution and direct outreach","Private showcases, property access and signage","Qualified inquiries and confidentiality","Proposed campaign launch","Weekly owner reporting","Offer comparison and negotiation","Due diligence and closing","Proposed services and marketing investment","Owner economics and estimated proceeds","Your decision and next steps","Your next commercial move"];
const ink="#191919",paper="#f6f2e9",white="#f8f3e8",gold="#8c7248",muted="#685f54",line="#d8d0c2",lightGold="#c8b28b",red="#ae282b";
const esc=(x:unknown)=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]!));
const money=(x:number)=>x.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0});
const rate=(x:number)=>x.toLocaleString("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2});
const num=(x:number)=>x.toLocaleString("en-US",{maximumFractionDigits:2});
const date=(x:string)=>new Date(x+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
const ASSET_REVIEW:Record<D["asset"],string>={"Office":"Suite availability, tenant roster, lease structure, operating expenses and parking.","Retail":"Tenant mix, co-tenancy clauses, exclusive uses, accessibility, frontage and visibility.","Industrial":"Loading, clear height, power, industrial use, yard, access and logistics.","Multifamily":"Unit mix, occupancy, rent roll, operating history and capital requirements.","Land / development":"Legal description, survey, zoning, entitlements, utilities, access and environmental constraints.","Hospitality":"Operating performance, franchise or management terms, condition and relevant approvals.","Mixed use / other":"Component uses, income streams, shared facilities, restrictions and expense allocation."};
type Layer={input:Buffer,left:number,top:number};
function approx(s:string,size:number){return [...s].reduce((n,c)=>n+(/[MW@%#]/.test(c)?.94:/[ilI1.,:; !'|]/.test(c)?.34:/[A-Z0-9]/.test(c)?.68:.56)*size,0)}
function wrap(s:string,width:number,size:number){const lines:string[]=[];let l="";for(const w of s.split(/\s+/)){if(!w)continue;if(approx(w,size)>width){if(l){lines.push(l);l=""}let part="";for(const c of w){if(approx(part+c,size)>width&&part){lines.push(part);part=""}part+=c}l=part;continue}if(l&&approx(l+" "+w,size)>width){lines.push(l);l=w}else l+=(l?" ":"")+w;}if(l)lines.push(l);return lines}
async function pic(buf:Buffer,w:number,h:number){return sharp(buf,{limitInputPixels:24_000_000}).rotate().resize(w,h,{fit:"cover"}).jpeg({quality:88}).toBuffer()}
const asset=(d:D,i:number)=>Buffer.from(d.photos[i%d.photos.length].split(",")[1],"base64");
const file=(p:string)=>join(process.cwd(),"public",p.replace(/^\//,""));
async function logo(){return sharp(await readFile(file("/images/brand/prime1-realty-logo.png"))).flatten({background:ink}).resize(112,53,{fit:"contain",background:ink}).png().toBuffer()}
export async function renderPage(d:D,a:Profile,index:number,watermark:string){
 if(!Number.isInteger(index)||index<0||index>=PAGE_TITLES.length)throw Error("Invalid page");
 const shapes:string[]=[],layers:Layer[]=[];const dark=[0,9,24].includes(index),bg=dark?ink:paper,fg=dark?white:ink,sub=dark?lightGold:muted,accent=dark?lightGold:gold;
 const rect=(x:number,y:number,w:number,h:number,f:string)=>shapes.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`);
 const text=(x:number,y:number,s:unknown,size=25,c=fg,font="Georgia",weight="normal",anchor="start")=>shapes.push(`<text x="${x}" y="${y}" font-family="${font},serif" font-size="${size}" fill="${c}" font-weight="${weight}" text-anchor="${anchor}">${esc(s)}</text>`);
 const fit=(x:number,y:number,s:string,w:number,size=30,c=fg,font="Georgia",weight="normal")=>{while(size>14&&approx(s,size)>w)size--;if(approx(s,size)>w)throw Error("Text exceeds available space");text(x,y,s,size,c,font,weight)};
 const para=(x:number,y:number,s:string,w:number,size=26,max=5,c=sub)=>{while(size>17&&wrap(s,w,size).length>max)size--;const ls=wrap(s,w,size);if(ls.length>max)throw Error("Presentation field is too long to render safely");ls.forEach((l,i)=>text(x,y+i*(size+7),l,size,c));return y+ls.length*(size+7)};
 const rule=(x:number,y:number,w:number)=>rect(x,y,w,1,dark?"#575047":line);
 const sec=(x:number,y:number,k:string,b:string,w=535,max=5)=>{fit(x,y,k.toUpperCase(),w,19,accent,"Arial","bold");para(x,y+39,b,w,26,max,fg)};
 const grid=(items:[string,string][])=>items.forEach(([k,b],i)=>sec(65+i%2*598,202+Math.floor(i/2)*218,k,b,535,5));
 const put=async(buf:Buffer,x:number,y:number,w:number,h:number)=>layers.push({input:await pic(buf,w,h),left:x,top:y});
 const essay=async(items:[string,string][],photo:number)=>{await put(asset(d,photo),687,165,528,410);items.forEach(([k,b],i)=>sec(65,202+i*218,k,b,570,5));text(687,601,"Owner authorized property image",17,sub,"Arial")};
 const rows=(data:[string,string][],y=174,rowH=49)=>{rect(65,y,1150,38,ink);text(78,y+25,"Consideration",18,"#ffffff","Arial","bold");text(775,y+25,"Proposed terms / evidence",18,"#ffffff","Arial","bold");data.forEach(([k,v],i)=>{const yy=y+38+i*rowH;rect(65,yy,1150,rowH,i%2?"#ece6da":"#fbf8f1");para(78,yy+26,k,670,23,1,ink);para(775,yy+24,v,425,21,rowH>=46?2:1,ink)});return y+38+data.length*rowH};
 const comps=(kind:"Sale"|"Lease",y=174,compact=false)=>{const co=d.comps.filter(c=>c.kind===kind);const xs=[65,272,380,500,625,781,935], ws=[207,108,120,125,156,154,280], hs=["Comparable","Status","Date","Size","Amount",kind==="Sale"?"Price / unit":"Rent basis","Evidence / distinction"];const rh=70;rect(65,y,1150,35,ink);hs.forEach((h,i)=>fit(xs[i]+9,y+22,h,ws[i]-14,16,"#fff","Arial","bold"));co.forEach((c,i)=>{const yy=y+35+i*rh;rect(65,yy,1150,rh,i%2?"#ece6da":"#fbf8f1");const values=[c.address,c.status,date(c.date),num(c.size)+" "+c.unit,kind==="Sale"?money(c.amount):rate(c.amount),kind==="Sale"?rate(c.amount/c.size):"/ "+c.unit+" / year",c.source+"; "+c.difference];values.forEach((v,j)=>para(xs[j]+9,yy+19,v,ws[j]-16,18,3,ink));});return y+35+co.length*rh};
 const S=SALE(d),L=LEASE(d),N=NOI(d),price=S?d.price!:0,cap=N!==null&&price>0?N/price:null;
 const occupied=d.occupied===undefined?"Not stated":num(d.occupied)+" "+d.unit;
 const capText=cap!==null?(cap*100).toFixed(2)+"%":"Not applicable";
 rect(0,0,1280,720,bg);
 if(index===0||index===24){
   await put(asset(d,index===24?1:0),456,0,824,720);rect(452,0,4,720,red);
   layers.push({input:await sharp(await logo()).resize(160,76).png().toBuffer(),left:62,top:48});
   text(62,160,"PRIVATE OWNER PRESENTATION",17,lightGold,"Arial","bold");
   (index===0?["Commercial","property","representation"]:["Your next","commercial","move"]).forEach((s,i)=>text(62,235+i*60,s,49));
   para(62,442,d.property,350,29,3,white);
   if(index===0){para(62,540,"Prepared for "+d.seller,348,23,2,lightGold);fit(62,604,date(d.meeting),345,20,white,"Arial");}
   else {fit(62,540,a.name,350,25,white);text(62,573,"Real Estate Advisor",19,lightGold,"Arial");fit(62,606,a.email,350,19,white,"Arial");fit(62,635,a.phone,350,19,white,"Arial")}
 }else{
   fit(65,83,index===8&&(N===null||!S||N<=0)?"Valuation and market evidence":PAGE_TITLES[index],1150,43);
   fit(65,115,d.property+"   /   "+d.market+"   /   "+date(d.meeting),1150,21,sub,"Arial");rule(65,137,1150);
   switch(index){
    case 1:grid([["Primary objective",d.sellerPriorities],["Owner control","Agree timing, confidentiality, pricing authority and access restrictions. "+d.objective+" is the proposed engagement."],["Property priorities",d.story],["Negotiation priorities",d.offerTerms]]);break;
    case 2:{
      if(a.photo){try{await put(await readFile(file(a.photo)),65,166,300,385)}catch{rect(65,166,300,385,"#e8e0d3");text(85,350,"Real Estate Advisor",23,muted)}}else{rect(65,166,300,385,"#e8e0d3");text(85,350,"Real Estate Advisor",23,muted)}
      fit(65,581,a.name,300,27,fg,"Georgia","bold");fit(65,610,a.email,300,17,sub,"Arial");
      sec(410,197,"Broker oversight","Antony Oseitutu, Broker of Record, oversees this engagement and brokerage controlled marketing.",780,3);
      sec(410,342,"Your designated advisor",a.name+". "+a.license+". "+a.phone,780,3);
      sec(410,488,"Specialist support","Professional creative, marketing and transaction specialists participate in the agreed scope as applicable.",780,3);break;
    }
    case 3:{
      const vals=[[num(d.size)+" "+d.unit,"Property size"],[occupied,"Occupied size"],[S?money(price):rate(d.leaseRate!),S?"Proposed asking price":"Annual rent per "+d.unit],[d.asset,"Asset type"]];
      vals.forEach(([v,l],i)=>{const x=65+i%2*320,y=220+Math.floor(i/2)*145;fit(x,y,v,300,42,fg,"Georgia","bold");fit(x,y+35,l,295,19,sub,"Arial");rule(x,y+63,285)});
      await put(asset(d,1),716,166,499,367);para(716,557,d.address,499,22,2,sub);para(65,572,d.assetDetails,620,21,2,sub);break;
    }
    case 4:grid([["Property records",d.preparation],["Asset specific evidence",ASSET_REVIEW[d.asset]],["Physical and legal diligence",d.diligence],["Confidentiality","Confirm public and restricted information with the owner. Obtain appropriate professional advice on unresolved issues."]]);break;
    case 5:await essay([["Submarket analysis",d.marketSource+" (evidence as of "+date(d.marketDate)+"). Review competition, demand and relevant verified transactions."],["Evidence and adjustments",d.pricingRationale]],2);break;
    case 6:{const y=comps(S?"Sale":"Lease");para(65,y+32,"Source: "+d.marketSource+". "+(S?"Sale amounts are total price; normalized amounts are price per "+d.unit+".":"Lease amounts represent annual rent per "+d.unit+". Compare verified expense basis and concessions."),1150,21,2,sub);break;}
    case 7:{
      if(N===null){grid([["Operating profile","An income capitalization analysis is not applicable to this engagement."],["Property analysis",d.assetDetails],["Relevant evidence",d.marketSource],["Owner information",d.diligence]])}
      else {const y=rows([["Potential annual rental income",money(d.potential!)],["Vacancy and credit loss","("+money(d.vacancy!)+")"],["Recovery and other income",money(d.recoveries!)],["Operating expenses","("+money(d.expenses!)+")"],[d.incomeBasis+" net operating income",money(N)]]);para(65,y+32,"Annual basis: "+d.incomePeriod+". Source: "+d.incomeSource+". NOI excludes debt service, income tax and capital expenditures; projections are not guarantees.",1150,21,3,sub)}break;
    }
    case 8:{
      if(cap!==null&&N!==null&&N>0&&cap>.005&&cap<.50){const rates=[cap-.005,cap,cap+.005,cap+.01],values=rates.map(r=>N/r),max=Math.max(...values);rates.forEach((r,i)=>{const y=199+i*90;text(65,y+32,(r*100).toFixed(2)+"%",27,fg,"Georgia","bold");rect(206,y,730*values[i]/max,43,i===1?gold:"#bfb5a4");text(1208,y+31,money(values[i]),28,fg,"Georgia","bold","end")});para(65,590,"Sensitivity uses "+money(N)+" annual "+d.incomeBasis.toLowerCase()+" NOI divided by assumed rates around the implied asking cap rate. This is a scenario analysis, not an appraisal or observed market cap rates.",1150,22,2,sub)}
      else grid([["Valuation method","Income sensitivity is not applicable or meaningful for the stated engagement."],["Market evidence",d.marketSource],["Pricing rationale",d.pricingRationale],["Review","Use relevant market evidence and confirm transaction economics with the owner."]]);break;
    }
    case 9:{
      fit(65,245,S?money(price):rate(d.leaseRate!)+" / "+d.unit+" / year",1150,82,white,"Georgia","bold");text(65,290,S?"Proposed asking price":"Proposed annual asking rent",26,lightGold,"Arial");rule(65,335,1150);
      fit(65,403,S?money(d.low!)+" to "+money(d.high!):num(d.leaseSpace!)+" "+d.unit,550,36,white,"Georgia","bold");text(65,440,S?"Supported proposed range":"Available space",22,lightGold,"Arial");
      fit(663,403,S?money(price/d.size)+" / "+d.unit:d.leaseBasis!,540,36,white,"Georgia","bold");text(663,440,S?"Asking price per unit":"Proposed expense basis",22,lightGold,"Arial");
      para(65,519,d.pricingRationale+(cap!==null&&cap>0?" Implied cap rate using stated annual NOI: "+capText+".":"")+" Proposed terms require owner agreement.",1150,26,3,white);break;
    }
    case 10:{
      if(L){const y=comps("Lease",172,true);para(65,y+29,num(d.leaseSpace!)+" "+d.unit+" available at "+rate(d.leaseRate!)+" per "+d.unit+" annually. "+d.leaseBasis+" basis. Illustrative annual rent at full take up: "+money(d.leaseSpace!*d.leaseRate!)+".",1150,22,2,ink);para(65,y+93,d.leaseDetails!,1150,22,2,sub)}
      else grid([["Engagement","The proposed engagement is a sale. No separate leasing terms are proposed."],["Current occupancy",occupied],["Lease documentation",d.diligence],["Negotiation","Any leasing opportunity outside the agreed scope requires owner and brokerage agreement."]]);break;
    }
    case 11:grid([["Investor and occupier audience",d.buyerFocus],["Property distinctions",d.assetDetails],["Investment or occupancy case",d.story],["Qualified engagement",d.privateAccess]]);break;
    case 12:await essay([["Professional visuals","Photography, cinematic film and aerial imagery are proposed as applicable and permitted. Services selected for this engagement appear in the agreed marketing scope."],["Digital presentation materials","Prepare verified plans, property page, brochures and virtual tours as applicable. Digital delivery is preferred; printing is available on request."]],2);break;
    case 13:grid([["Public offering summary","Approved executive summary, verified asset information, location, asking terms and contact information."],["Confidential memorandum","Authorized financial and lease information, sources, operating assumptions, diligence summaries and relevant risks."],["Secure diligence access",d.privateAccess],["Accuracy and rights","Owner authorized documents, evidence and images only. Separate public marketing from confidential information."]]);break;
    case 14:grid([["Buildout platform","Prime 1 Realty manages authorized commercial property marketing through its brokerage controlled Buildout platform."],["Distribution approach",d.advertising],["Targeted direct marketing",d.buyerFocus],["Brokerage inquiry intake","Property inquiries route through Prime 1 Realty for qualification and broker managed assignment."]]);break;
    case 15:await essay([["Curated showcases",d.eventPlan],["Signage and property access",d.signage]],1);break;
    case 16:grid([["Central inquiry intake","Prime 1 receives and records inquiries before broker managed assignment."],["Qualification","Verify prospective buyer or tenant identity, representation, motivation, timing and financial readiness using consistent lawful criteria."],["Controlled access",d.privateAccess],["Protected information","Release sensitive information to authorized participants only and document access as agreed."]]);break;
    case 17:{const stages=[["Presentation",d.meeting],["Proposed launch",d.launch],["First review",d.firstReview],["Proposed expiration",d.expiration]];rule(65,253,1150);stages.forEach(([k,v],i)=>{const x=65+i*293;rect(x+20,235,36,36,i===0?red:gold);text(x+38,260,String(i+1),19,"#fff","Arial","bold","middle");fit(x,323,k,278,27,fg,"Georgia","bold");fit(x,370,date(v),278,27,sub)});para(65,510,"Obtain written authorization, verify records and approved marketing scope, launch, monitor response and report to the owner. "+d.nextAction,1150,26,3,sub);break;}
    case 18:grid([["Owner reporting",d.reporting],["Prospect feedback","Report qualified inquiries, tours, objections, meaningful engagement and active negotiations."],["Market conditions","Review competing inventory, comparable activity and material changes in the property position."],["Recommendations","Document decisions and obtain owner approval for material pricing or campaign changes."]]);break;
    case 19:grid([["Material offer terms",d.offerTerms],["Financial readiness","Compare buyer financing or proof of funds, tenant credit where relevant and other transaction conditions."],["Negotiation","Present material terms promptly, explain tradeoffs and negotiate in accordance with owner instructions."],["Execution risk","Review deposits, deadlines, contingencies, diligence, closing or commencement terms as applicable."]]);break;
    case 20:grid([["Letter of intent and contract","Review proposed terms with the owner and appropriate professionals. Confirm documentation and agreed milestones."],["Due diligence",d.diligence],["Closing or lease execution",d.closingPlan],["Completion and handover",d.handover]]);break;
    case 21:{const n=d.services.length;d.services.forEach((s,i)=>{const x=65+i%2*598,y=184+Math.floor(i/2)*39;text(x,y,"•",21,gold);fit(x+25,y,s,525,22)});const y=Math.max(465,184+Math.ceil(n/2)*39+10);rule(65,y,1150);para(65,y+32,"Proposed marketing budget: "+money(d.marketingBudget)+". "+d.marketingScope,1150,23,2,fg);para(65,y+91,"Compensation is negotiable. "+d.compensationTerms+" No expense is committed by this presentation.",1150,21,2,sub);break;}
    case 22:{
      if(!S){grid([["Leasing economics",num(d.leaseSpace!)+" "+d.unit+" at "+rate(d.leaseRate!)+" per "+d.unit+" annually."],["Lease terms",d.leaseDetails!],["Negotiable compensation",d.compensationTerms],["Owner decision","Evaluate tenant economics, concessions, improvement costs, recoveries and agreed lease obligations."]]);break}
      const val=(v?:number)=>v===undefined?"Confirm verified amount":money(v);const known=[d.closingCosts,d.mortgagePayoff,d.credits,d.compensationEstimate].every(v=>v!==undefined);const net=known?money(price-d.closingCosts!-d.mortgagePayoff!-d.credits!-d.compensationEstimate!):"Calculate once inputs are verified";
      const y=rows([["Proposed gross sale price",money(price)],["Less outstanding debt",val(d.mortgagePayoff)],["Less estimated brokerage compensation",val(d.compensationEstimate)],["Less closing costs and expenses",val(d.closingCosts)],["Less adjustments and credits",val(d.credits)],["Estimated net proceeds",net]],174,45);para(65,y+32,"Estimates depend on verified figures and agreed terms. Compensation is negotiable. Work with qualified legal, tax and accounting professionals as appropriate.",1150,22,2,sub);break;
    }
    case 23:grid([["Confirm objectives",d.sellerPriorities],["Confirm evidence","Provide authorized property and financial documents. Resolve material discrepancies before market launch."],["Review proposal",d.compensationTerms],["Authorize representation",d.nextAction+". Written brokerage agreement required before marketing."]]);break;
   }
   rule(65,640,1150);layers.push({input:await logo(),left:65,top:652});text(195,681,"Prime 1 Realty   /   Proposed services and terms subject to written agreement.",17,sub,"Arial");text(1215,681,String(index+1).padStart(2,"0"),17,sub,"Arial","normal","end");
 }
 const base=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720">'+shapes.join("")+"</svg>")).png().toBuffer();
 let output=await sharp(base).composite(layers).png().toBuffer();
 if(watermark){const over=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect x="740" y="0" width="540" height="34" fill="#191919"/><text x="1260" y="23" text-anchor="end" font-family="Arial" font-size="15" font-weight="bold" fill="#fff">'+esc(watermark)+'</text></svg>');output=await sharp(output).composite([{input:over,top:0,left:0}]).png().toBuffer()}
 return sharp(output).jpeg({quality:90}).toBuffer();
}
export async function makePDF(d:D,a:Profile,watermark:string){
 const pages:Buffer[]=[];for(let i=0;i<PAGE_TITLES.length;i++)pages.push(await renderPage(d,a,i,watermark));
 let pdf=pdfFromJpegs(pages);for(const q of [78,65,53]){if(pdf.length<=3_900_000)break;pdf=pdfFromJpegs(await Promise.all(pages.map(b=>sharp(b).jpeg({quality:q}).toBuffer())))}
 if(pdf.length>3_900_000)throw Error("Presentation exceeds safe export size.");return pdf;
}
