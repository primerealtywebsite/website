/**
 * Prime 1 Property Management: service criteria, board deliverables, responsibilities and the
 * proposal-to-transition process. Shared by /property_management, the homepage, the proposal form and llms.
 *
 * OPEN ITEM (Antony): confirm the written criteria for qualifying rental portfolios. The wording
 * below is deliberately general until he supplies them.
 */
/**
 * Account acceptance (Antony, 2 Dec 2026): Prime 1's internal minimum account requirements must reflect his
 * approved business policies and must NOT be published or enforced on the site until he approves them in writing.
 * The previous "10+ units AND $100K budget" gate was removed from all public copy and from the proposal form.
 * Florida's statutory licensing thresholds (below) are a separate matter and are not Prime 1 criteria.
 */
export const ELIGIBILITY = "Prime 1 Property Management reviews each association and property against its account acceptance criteria before preparing a proposal.";

/**
 * Chapter 468, Part VIII, Florida Statutes, stated accurately: the licensing requirement applies to persons and firms
 * who PERFORM community association management for compensation (s. 468.431–468.432) where the association has more
 * than 10 units or an annual budget over $100,000. It does not require a board to hire a manager.
 */
export const STATUTE_NOTE =
  "Under Chapter 468, Part VIII, Florida Statutes, individuals who provide community association management services for compensation must hold a community association manager (CAM) license, and management firms must hold a CAM firm license, when the association has more than 10 units or an annual budget over $100,000. Florida law does not require an association board to hire a manager; an association may self-manage.";

export const ASSOCIATION_TYPES = ["Homeowners association (HOA)", "Condominium association", "Commercial property owners' association", "Commercial condominium association", "Commercial property (retail, office, medical, industrial/flex, mixed-use)"] as const;

/** Distinct management services (Antony, 2 Dec 2026: clearly differentiate each). */
export const SERVICE_CRITERIA = [
  { t: "Homeowners association management", b: "Governed by Chapter 720: board meetings and notices, assessments and collections, covenant enforcement, architectural review and association records." },
  { t: "Condominium association management", b: "Governed by Chapter 718: budgets and reserves, owner meetings, official records and coordination of milestone inspections and structural integrity reserve studies by qualified professionals." },
  { t: "Commercial property owners' & commercial condominium associations", b: "Retail centers, office parks, medical office and industrial/flex associations: shared-cost budgeting, common area operations, vendor oversight and owner reporting." },
  { t: "Commercial property management", b: "For owners of income-producing commercial property: tenant relations, lease administration, rent and Common Area Maintenance (CAM) charge collection and reconciliations, operating budgets and owner reporting." },
  { t: "Qualifying rental portfolio management", b: "Residential rental homes owned by investors and managed by Prime 1 Realty under its brokerage license. Portfolios are reviewed individually before a proposal." },
];

export const DELIVERABLES = [
  ["Inspections", "Scheduled common-area and site inspections with written findings, photos and follow-up on open items."],
  ["Board reporting", "A regular manager's report for every board meeting: open work orders, violations, vendor status, collections and upcoming deadlines."],
  ["Budgeting & financial reporting", "Annual budget preparation, monthly financial statements and delinquency reporting for board review."],
  ["Vendor oversight", "Bids, contracts, insurance certificates and performance follow-up for association vendors."],
  ["Covenant enforcement & architectural review", "Consistent violation notices and administration of architectural review applications under the governing documents."],
  ["Meetings, notices & records", "Meeting notices, agendas and minutes support, and maintenance of association records under Florida statutes."],
  ["Independent professionals", "Engineers, architects, reserve study providers, attorneys and CPAs are engaged by the association. We coordinate their schedules and follow up; we do not perform structural inspections or reserve studies."],
] as const;

export const BOARD_DECIDES = [
  "Policy, rules and enforcement decisions",
  "The annual budget, reserves and assessments",
  "Approval of contracts and spending above the agreed limit",
  "Hiring and replacing vendors",
  "Legal action and collections referrals",
];

export const MANAGER_HANDLES = [
  "Day-to-day administration under the management agreement",
  "Carrying out board decisions and reporting back",
  "Inspections, work orders and vendor coordination",
  "Collections, financial records and statements",
  "Owner and resident communication through the portal",
];

export const PROPOSAL_STEPS = [
  ["Request a proposal", "Tell us about the association, its location, unit count and primary concern. Attach your RFP if you have one."],
  ["Scope & site review", "We review the governing documents, budget and open issues, and the site coverage the property needs."],
  ["Written proposal", "Scope, responsibilities, reporting, site coverage and fees, presented to the board."],
  ["Transition, if selected", "We coordinate the transfer of records, open work orders, vendor information and resident portal access from your current manager."],
] as const;

export const RESIDENT_LINKS = [
  { label: "Resident & association portal login", key: "resident" as const, desc: "Your Buildium Resident Center account" },
  { label: "Pay dues or rent online", key: "resident" as const, desc: "In the portal: Payments" },
  { label: "Submit a maintenance request", key: "resident" as const, desc: "In the portal: Requests" },
  { label: "Community documents", key: "resident" as const, desc: "In the portal: Documents" },
];
