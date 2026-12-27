export const SECTIONS = [
  { title: "Opportunity & authority", hint: "Identify the engagement before collecting documents or making commitments.", items: [
    "Confirm property type, transaction objective (sale, lease or both) and owner's authority to engage Prime 1.",
    "Check existing exclusive representation, release requirements, conflicts and any co-broker arrangements.",
    "Confirm seller or landlord objectives, timing, confidentiality, decision makers and engagement expectations.",
    "Obtain broker direction on representation, approved forms, negotiable compensation and scope of services."
  ] },
  { title: "Property & documentation", hint: "Use authorized records. Do not upload financial, personal or seller information here.", items: [
    "Verify parcel identifiers, ownership, location, size, building specifications, surveys, site plans and available disclosures.",
    "Identify permitted uses, zoning, access, parking, utilities, restrictions, association documents and relevant environmental or physical reports.",
    "Obtain authorized rent roll, leases, amendments, expenses, operating statements, taxes, assessments and capital improvement information where applicable.",
    "Separate public marketing facts from confidential due diligence; confirm rights to all images, plans, logos and data."
  ] },
  { title: "Market position & pricing", hint: "Prepare an evidence-based recommendation, not an appraisal or guaranteed outcome.", items: [
    "Compare relevant recent closed sales, lease transactions, available competing properties, submarket conditions and transaction dates.",
    "Reconcile asking price or lease terms with verified comparable evidence, property condition and income profile.",
    "For income property, reconcile historical and projected income, vacancy, operating costs, NOI and yield assumptions; label sources and uncertainties.",
    "For leasing, compare rent basis, concessions, escalations, term, tenant improvements, expense pass-throughs, and availability where relevant."
  ] },
  { title: "Presentation & positioning", hint: "Prepare an original Prime 1 proposal for the owner. Do not issue an approved marketing package yourself.", items: [
    "Develop the property's investment or occupier thesis, differentiators, target audiences and relevant risks.",
    "Prepare the proposed executive summary, verified property facts, market evidence, positioning and recommended terms.",
    "Propose a tailored marketing scope: photography, film, aerial imagery, floor plans, site plans, signage and digital property materials as appropriate.",
    "Prepare proposed reporting cadence, launch timetable, services, expenses and compensation for broker review."
  ] },
  { title: "Broker review & authority", hint: "The brokerage controls Buildout, marketing commitments and commercial listing approval.", items: [
    "Present your proposed terms, sources, risk disclosures, confidential document handling plan and marketing expense budget to Antony.",
    "Obtain written broker approval before any listing proposal is delivered as approved, marketing expenditure is incurred or vendor instruction is issued.",
    "Obtain the appropriate signed brokerage listing or leasing agreement and owner permissions prior to launch.",
    "Submit approved listing information for broker-managed Buildout preparation; do not use the broker's credentials or purchase a seat."
  ] },
  { title: "Launch & distribution", hint: "Only authorized, approved material reaches the market.", items: [
    "Plan authorized Buildout listing, relevant commercial listing networks, broker outreach, brokerage database, direct marketing and appropriate social channels.",
    "Verify all public claims, image permissions, signs, property access, owner restrictions and applicable platform rules before publication.",
    "Prepare an approved offering memorandum or leasing brochure, and a separate confidential diligence process where needed.",
    "Route every inquiry through Prime 1; follow broker assignment, qualification and confidentiality procedures."
  ] },
  { title: "Negotiation & due diligence", hint: "Maintain broker visibility throughout the transaction.", items: [
    "Confirm buyer or tenant representation, qualification, confidentiality and owner-authorized access to diligence materials.",
    "Evaluate indications, LOIs and offers for price or rent, deposit, timing, contingencies, financing and other material terms.",
    "Present offers promptly and objectively; document owner instructions and obtain required broker review of transaction documents.",
    "Track inspections, lender or equity conditions, title, lease assignment or estoppels, closing milestones and secure records as applicable."
  ] },
  { title: "Reporting & closing", hint: "Track results and complete the brokerage record.", items: [
    "Report inquiry activity, qualified prospects, tours, feedback, competitive changes and next actions at the agreed cadence.",
    "Recommend evidence-based changes to positioning or terms; obtain owner and broker authorization before implementing changes.",
    "Use the approved transaction workflow; verify signed documents, deadlines, closing statement and commission reconciliation with the brokerage.",
    "Confirm delivery obligations, handover, records, marketing removal and next relationship opportunity."
  ] }
] as const;
export const ASSET_CHECKS: Record<string, string[]> = {
  "Office": ["Tenant roster; suite availability and floor plans", "Lease structure; operating expenses and concessions"],
  "Retail": ["Tenant mix; anchors, co-tenancy and exclusive-use clauses", "Traffic, visibility, frontage and access"],
  "Industrial": ["Clear height, loading, power, truck access and yard", "Permitted uses, building condition and logistics"],
  "Multifamily": ["Unit mix, occupancy, rent roll and operating history", "Capital needs, concessions and verified income"],
  "Land / development": ["Survey, zoning, entitlement status and access", "Utilities, environmental constraints and development assumptions"],
  "Hospitality": ["Operating performance, management / franchise terms", "Property condition and applicable licensing / approvals"],
  "Mixed use / other": ["Component uses and separate income streams", "Shared facilities, restrictions and cost allocation"]
};
