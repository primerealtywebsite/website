import { LISTING_COVERAGE, RESIDENTIAL_LISTING_COVERAGE, LISTING_REQUIREMENT, MANAGEMENT_REQUIREMENT, TAMPA_COMMERCIAL_CAM_PATH } from "@/content/lead-qualification";
import { idx, site } from "@/config/site";
import type { StandardEvent } from "@/lib/meta";
import type { FlowKey, IntakeLeadType } from "@/components/funnel/flows";
import type { Faq } from "@/components/sections/Blocks";

export type ServicePageData = {
  path: string;
  category: string;
  leadType: IntakeLeadType;
  /** Question flow for the hero form when it differs from leadType (e.g. commercialPM). */
  funnelFlow?: FlowKey;
  crumbs: { label: string; href: string }[];
  meta: { title: string; description: string };
  schema: { name: string; serviceType: string };
  hero: {
    eyebrow: string;
    h1: string;
    lede: string;
    image: string;
    imageAlt: string;
    bullets: string[];
    secondary?: { label: string; href: string; event?: StandardEvent; custom?: string; params?: Record<string, string> };
    funnelTitle?: string;
  };
  answer: { q: string; a: string };
  includes: { title: string; intro: string; items: string[]; image: string; imageAlt: string; id?: string };
  audiences?: { title: string; intro?: string; items: { title: string; body: string }[] };
  extra?: "sellerSample" | "rentalManagement" | "valuationExplainer";
  steps: { title: string; intro?: string; items: { title: string; body: string }[] };
  faqs: Faq[];
  related: { label: string; href: string; desc: string }[];
  cta: { title: string; body: string; label: string };
};

const LINK = {
  sell: { label: "Sell your home", href: "/sell-your-home", desc: "Pricing, marketing and negotiation" },
  value: { label: "What's my home worth?", href: "/home-valuation", desc: "Free broker value range" },
  buy: { label: "South Florida MLS search", href: "/south-florida-listings", desc: "Public property listings" },
  pm: { label: "HOA & property management", href: "/property_management", desc: "Licensed CAM firm" },
  tampaCommercialCAM: { label: "Tampa Bay commercial association management", href: TAMPA_COMMERCIAL_CAM_PATH, desc: "Commercial condominium and property owners’ associations" },
  cpm: { label: "Commercial property management", href: "/commercial_property_management", desc: "Operations and reporting" },
  owner: { label: "Owner's representation", href: "/owners-representation", desc: "Protect your project" },
  commercial: { label: "Commercial real estate", href: "/commercial", desc: "Commercial sales and property management" },
  acq: { label: "Sell commercial property", href: "/sales_acquisitions", desc: "Commercial seller representation" },
  lease: { label: "Commercial listings", href: "/commercial_properties", desc: "Prime 1 commercial properties" },
  fin: { label: "Mortgage calculator", href: "/financing", desc: "Estimate a monthly payment" },
  resident: { label: "Resident services", href: "/resident_services", desc: "Rent, maintenance, move-out" },
  tampa: { label: "Florida city guides", href: "/areas", desc: "Neighborhoods and what to know, city by city" },
};

export const SERVICES: Record<string, ServicePageData> = {
  sell: {
    path: "/sell-your-home",
    category: "sell",
    leadType: "sell",
    crumbs: [{ label: "Sell your home", href: "/sell-your-home" }],
    meta: {
      title: "Sell a Luxury Home in Tampa Bay or South Florida | Prime 1 Realty",
      description: "Seller representation for Tampa Bay and South Florida homes. Request a pricing and listing consultation.",
    },
    schema: { name: "Home seller representation in Florida", serviceType: "Real estate listing and seller representation" },
    hero: {
      eyebrow: "Sell with Prime 1",
      h1: "Luxury home seller representation in Tampa Bay and South Florida",
      lede: "Your home deserves a considered strategy. Prime 1 Realty offers private listing consultations, pricing guidance, cinematic property presentation and sophisticated marketing in Tampa Bay and South Florida, including Palm Beach and the Treasure Coast.",
      image: "/images/buy/florida-pool-home-at-dusk.jpg",
      imageAlt: "Modern Florida home with a pool at dusk",
      bullets: ["No obligation to list", "Prepared by a licensed broker", "Individual listing review"],
      funnelTitle: "Free property analysis",
    },
    answer: {
      q: "How do I sell my house in Florida?",
      a: "Start with a pricing analysis based on recent comparable sales and the homes you would compete with today. Then prepare the home, launch it on the MLS with professional marketing, review offers on price and terms, and coordinate inspections, appraisal and closing. Prime 1 handles each step and keeps you updated until the keys change hands.",
    },
    includes: {
      title: "What does Prime 1 do for sellers?",
      intro: "Seller representation covers everything from the first price conversation to closing day.",
      items: [
        "Comparable sales and active competition review",
        "Pricing strategy with a clear range and reasoning",
        "Property preparation, professional photography, cinematic film and drone imagery",
        "Refined digital marketing, MLS exposure and targeted buyer outreach",
        "Curated broker previews, catered property events and premium signage where community rules permit",
        "Showing coordination and buyer feedback",
        "Offer review, negotiation and counteroffers",
        "Inspection, appraisal and closing coordination",
      ],
      image: "/images/sell/two-story-home-front-lawn.jpg",
      imageAlt: "Family home with a front lawn, ready to list",
    },
    extra: "sellerSample",
    audiences: {
      title: "Who we help sell",
      items: [
        { title: "Move-up and downsizing owners", body: "Coordinate the sale with your next purchase so you are not paying two mortgages longer than needed." },
        { title: "Relocating sellers", body: "Sell from out of town with remote signing options where the title company offers them." },
        { title: "Landlords and investors", body: "Sell a rental with tenants in place or after a planned move-out." },
        { title: "Inherited homes", body: "A calm, step-by-step plan for families handling an estate property." },
      ],
    },
    steps: {
      title: "How selling with Prime 1 works",
      items: [
        { title: "Tell us about the home", body: "Share your address, estimated sale price and timing so we can assess the listing." },
        { title: "Review your analysis", body: "We walk you through comparable sales, competition and a pricing range, in person or by phone." },
        { title: "Launch and negotiate", body: "Your home goes live with a marketing plan. We review every offer with you on price and terms." },
        { title: "Transaction oversight", body: "We coordinate inspection, appraisal, title and closing deadlines." },
      ],
    },
    faqs: [
      { q: "How are residential listing opportunities evaluated?", a: LISTING_REQUIREMENT },
      { q: "Is a property analysis the same as an appraisal?", a: "No. A broker property analysis is a professional opinion of market position based on comparable sales and current competition. An appraisal is a formal valuation, usually ordered by a lender." },
      { q: "Do I need to be ready to sell before contacting you?", a: "No. Many owners start a few months early so they can plan repairs, timing and their next move. There is no obligation to list." },
      { q: "What areas do you serve?", a: RESIDENTIAL_LISTING_COVERAGE },
      { q: "What details help you price my home?", a: "The address, bedrooms and bathrooms, major updates and their years (roof, HVAC, kitchen), any known issues, and whether the home is occupied or rented." },
      { q: "What happens after I submit the form?", a: "The brokerage reviews your request and assigns it for follow-up, usually within one business day." },
    ],
    related: [LINK.value, LINK.buy, LINK.fin],
    cta: { title: "Find out what your home could sell for", body: "A broker-prepared analysis, free and with no obligation.", label: "Get my property analysis" },
  },

  valuation: {
    path: "/home-valuation",
    category: "valuation",
    leadType: "valuation",
    crumbs: [{ label: "Home valuation", href: "/home-valuation" }],
    meta: {
      title: "What's My Home Worth? Free Florida Home Valuation | Prime 1",
      description: "Get a free home value range for your Florida home, prepared by a licensed broker using recent nearby sales. Not an automated guess. Takes 60 seconds.",
    },
    schema: { name: "Free home valuation in Florida", serviceType: "Broker price opinion / comparative market analysis" },
    hero: {
      eyebrow: "Free home valuation",
      h1: "What's my home worth in today's Florida market?",
      lede: "Online estimates can miss by tens of thousands of dollars because they cannot see your upgrades or condition. Answer a few questions and a broker sends a value range based on real nearby sales.",
      image: "/images/areas/tampa-bay-aerial-homes-with-pools.jpg",
      imageAlt: "Aerial view of Florida homes with backyard pools",
      bullets: ["Broker-prepared, not automated", "Based on recent nearby sales", "No obligation, no pressure"],
      funnelTitle: "Home value report",
    },
    answer: {
      q: "How is my home's value calculated?",
      a: "We compare your home with similar homes that sold nearby in recent months, then adjust for size, condition, updates, lot and location. We also look at homes currently for sale, since that is your competition. The result is a realistic price range, not a single automated number.",
    },
    includes: {
      title: "What's in your home value report?",
      intro: "A clear range you can plan around, with the reasoning behind it.",
      items: [
        "Recent comparable sales near your home",
        "Active and pending listings you would compete with",
        "A suggested value range with adjustments explained",
        "Typical days on market for similar homes",
        "Updates that tend to add value, and ones that usually don't",
      ],
      image: "/images/buy/bright-living-room-interior.jpg",
      imageAlt: "Bright updated living room with large windows",
    },
    extra: "valuationExplainer",
    steps: {
      title: "How it works",
      items: [
        { title: "Answer four questions", body: "Address, bedrooms, condition and timing. About 60 seconds." },
        { title: "We pull the data", body: "A broker reviews recent sales and current listings around your home." },
        { title: "Get your range", body: "We send your value range and are happy to walk you through it." },
      ],
    },
    faqs: [
      { q: "Is this an automated estimate?", a: "No. A licensed broker reviews your details and nearby sales. Automated estimates use public records only and cannot see upgrades or condition." },
      { q: "Is the valuation free?", a: "Yes. There is no cost and no obligation to list your home." },
      { q: "How accurate is a broker valuation?", a: "It is usually closer than an online estimate because it accounts for condition and updates. It is still an opinion of market value, not a formal appraisal." },
      { q: "How long does it take?", a: "Most value ranges are sent within one business day of your request, depending on the property and available sales data." },
    ],
    related: [LINK.sell, LINK.fin, LINK.buy],
    cta: { title: "Get your home value range", body: "Broker-prepared, free and with no obligation.", label: "Start my home valuation" },
  },

  management: {
    path: "/property_management",
    category: "property_management",
    leadType: "management",
    crumbs: [{ label: "Property management", href: "/property_management" }],
    meta: {
      title: "HOA & Condo Association Management in Florida | Prime 1",
      description: "Licensed Florida CAM firm for HOAs, condominium and commercial associations throughout Florida. Request a proposal or call (813) 295-8215.",
    },
    schema: { name: "Community association management in Florida", serviceType: "Community association management and property management" },
    hero: {
      eyebrow: "Prime 1 Property Management",
      h1: "Community association management throughout Florida",
      lede: "Prime 1 Property Management is a licensed Florida community association management firm serving homeowners associations, condominium associations, commercial property owners' associations and commercial property owners throughout Florida. Management proposals are customized to the property and board’s requirements.",
      image: "/images/blog/florida-condo-association-marina.jpg",
      imageAlt: "Condominium towers with palm trees in Tampa",
      bullets: ["Licensed Florida CAM firm", "Financial reporting, budgeting and inspections", "24/7 live telephone answering for community association emergencies"],
      funnelTitle: "Association management proposal",
    },
    answer: {
      q: "What does a community association manager do?",
      a: "A community association manager administers the association's business under the board's direction: budgets and financial reporting, collections, inspections, covenant enforcement, architectural review administration, meeting notices, association records and vendor oversight. The board sets policy and makes decisions; the manager carries them out and reports back under the management agreement.",
    },
    includes: {
      title: "What does association management include?",
      intro: "For homeowners, condominium and commercial property owners' associations throughout Florida.",
      items: [
        "Financial reporting, budgeting and collections",
        "Common-area inspections with written findings",
        "Covenant enforcement and architectural review administration",
        "Meeting notices, agendas and association records",
        "Vendor bids, contracts and oversight",
        "Scheduling of reserve studies and structural inspections performed by independent licensed professionals",
        "Professional administration under the management agreement",
      ],
      image: "/images/blog/florida-waterfront-condo-community-aerial.jpg",
      imageAlt: "Aerial view of a waterfront condominium community in Florida",
    },
    extra: "rentalManagement",
    audiences: {
      title: "Who we manage for",
      items: [
        { title: "Homeowners associations", body: "Boards that need consistent administration, covenant enforcement, architectural review and financial reporting." },
        { title: "Condominium associations", body: "Boards managing budgets, reserves, insurance and milestone inspection and structural integrity reserve study obligations." },
        { title: "Commercial associations", body: "Commercial property owners' and commercial condominium associations: shared-cost budgets, common areas and owner reporting." },
        { title: "Rental portfolio owners", body: "Qualifying residential rental portfolios, managed by Prime 1 Realty under its brokerage license." },
      ],
    },
    steps: {
      title: "How switching to Prime 1 works",
      items: [
        { title: "Request a proposal", body: "Association name, location, unit count and primary concern. Attach your RFP if you have one." },
        { title: "Scope & site review", body: "We review your documents, budget, open issues and the site coverage the property needs." },
        { title: "Written proposal", body: "Scope, responsibilities, reporting, site coverage and fees, presented to the board." },
        { title: "Transition, if selected", body: "We transfer records, open work orders, vendor information and resident portal access from your current manager." },
      ],
    },
    faqs: [
      { q: "How are management fees determined?", a: MANAGEMENT_REQUIREMENT },
      { q: "Is Prime 1 Property Management licensed?", a: "Yes. Prime 1 Property Management is a licensed Florida community association management firm, and Antony Oseitutu serves as its designated community association manager. Licenses can be verified at myfloridalicense.com." },
      { q: "Is our association required to hire a manager?", a: "No. Florida law does not require an association board to hire a manager. Under Chapter 468, Part VIII, Florida Statutes, the licensing requirement applies to individuals and firms that provide community association management for compensation when the association has more than 10 units or an annual budget over $100,000. An association that hires a manager in those circumstances should hire a licensed one." },
      { q: "Which associations and properties do you accept?", a: "We review each association and property against our account acceptance criteria before preparing a proposal. Share the details in the proposal form and our management team will follow up." },
      { q: "Do you manage rental properties?", a: "Yes, qualifying residential rental portfolios. Rental property management is a real estate brokerage service, so Prime 1 Realty provides it under its brokerage license; it does not involve a community association manager license." },
      { q: "How do owners and residents access information?", a: "Through Prime 1's secure online portal (powered by Buildium), for associations and rental properties under Prime 1 management. Owners receive statements, reports and documents; residents and association members use the portal for payments, maintenance requests and community documents." },
      { q: "How do you handle the transition from our current manager?", a: "We coordinate the transfer of records, bank accounts, vendor information, open work orders and resident portal access so the board is not left doing it." },
      { q: "Which areas do you serve?", a: "Associations throughout Florida. Site coverage for your property is part of the proposal." },
      { q: "Do you perform milestone inspections or reserve studies?", a: "No. Milestone inspections and structural integrity reserve studies must be performed by independently qualified professionals, such as licensed engineers or architects, engaged by the association. We help the board schedule them, track deadlines and follow up on the findings the board approves." },
      { q: "What is your emergency service?", a: "24/7 live telephone answering for community association emergencies at (813) 295-8215. Routine requests are handled during office hours, Monday to Friday, 9 AM to 5 PM ET." },
    ],
    related: [LINK.tampaCommercialCAM, LINK.cpm, LINK.owner, LINK.resident],
    cta: { title: "Request a management proposal", body: "Our management team reviews every request and follows up, usually within one business day.", label: "Request a proposal" },
  },

  tampaCommercialCAM: {
    path: TAMPA_COMMERCIAL_CAM_PATH,
    category: "commercial_association_management",
    leadType: "management",
    crumbs: [{ label: "Property management", href: "/property_management" }, { label: "Tampa Bay commercial associations", href: TAMPA_COMMERCIAL_CAM_PATH }],
    meta: {
      title: "Tampa Bay Commercial Association Management | Prime 1",
      description: "Customized proposals for large Tampa Bay commercial condominiums and owners’ associations, office and medical campuses, industrial parks and master associations.",
    },
    schema: { name: "Tampa Bay commercial association management", serviceType: "Medical office condominium and commercial property owners’ association management" },
    hero: {
      eyebrow: "Prime 1 Property Management",
      h1: "Management for large commercial associations in Tampa Bay",
      lede: "Prime 1 Property Management focuses on large commercial condominiums and property owners’ associations with complex operations, including multiple building office and medical campuses, industrial and business parks, retail centers, mixed use developments and commercial master associations. Request a customized proposal based on your association’s requirements.",
      image: "/images/commercial/white-commercial-building.jpg",
      imageAlt: "Landscaped courtyard between commercial office buildings",
      bullets: ["Budget and financial reporting", "Common-area inspections and vendor oversight", "Management transitions and RFP responses"],
      funnelTitle: "Commercial association management proposal",
    },
    answer: {
      q: "Who manages commercial property owners’ associations in Tampa Bay?",
      a: "Prime 1 Property Management is a Tampa-based Florida CAM firm that prepares management proposals for commercial association boards. Its work can include shared expense budgets, board reporting, assessments, vendor oversight and common-area operations. Jennifer Rivera, LCAM, reviews proposals with the office.",
    },
    includes: {
      title: "What a commercial association proposal covers",
      intro: "We build the scope around the assets, the board’s responsibilities and the work the association needs handled.",
      items: [
        "Board and owner reporting, budgets and assessment administration",
        "Common-area maintenance, inspections and vendor oversight",
        "Current contract dates, records transfer and open-item review",
        "Reporting schedules, staffing arrangements and transition costs",
      ],
      image: "/images/commercial/glass-office-interior.jpg",
      imageAlt: "Interior of a commercial office building",
    },
    steps: {
      title: "How to request a proposal",
      items: [
        { title: "Send the property details", body: "Share the location, association type, scope and current budget. Attach your RFP if you have one." },
        { title: "Set the timeline", body: "Tell us when your board needs a response and when the current agreement renews." },
        { title: "Review the scope", body: "We confirm site coverage, reporting needs and staffing before providing written fees and transition terms." },
      ],
    },
    faqs: [
      { q: "Which commercial associations are a fit?", a: "Large commercial owners’ associations and commercial condominiums in Tampa Bay with shared infrastructure, sophisticated financial reporting and significant operational responsibilities. These include office and medical campuses, industrial parks, retail and mixed use developments, and commercial master associations." },
      { q: "Who reviews a medical office association proposal?", a: "Jennifer Rivera, LCAM, reviews the board’s scope and financial requirements. Her background includes onsite and portfolio association management and accounting for industrial and commercial properties." },
      { q: "Can Prime 1 respond to a management RFP before our current contract expires?", a: "Boards can attach an RFP and provide the proposal deadline, current contract renewal date and planned transition date. We use those dates to confirm whether we can fit the board’s timetable." },
      { q: "What fees should the board budget for?", a: MANAGEMENT_REQUIREMENT },
      { q: "What should we send for a useful proposal?", a: "Send the property address, unit or building count, operating budget, current scope, staffing needs and decision deadline. A current RFP or scope of work helps us prepare an accurate response." },
    ],
    related: [LINK.pm, LINK.cpm],
    cta: { title: "Request a commercial association proposal", body: "Include the board’s deadline, the scope and the planned transition date.", label: "Request a proposal" },
  },

  commercialPM: {
    path: "/commercial_property_management",
    funnelFlow: "commercialPM",
    category: "commercial_property_management",
    leadType: "management",
    crumbs: [
      { label: "Property management", href: "/property_management" },
      { label: "Commercial property management", href: "/commercial_property_management" },
    ],
    meta: {
      title: "Commercial Property Management in Florida | Prime 1",
      description: "Commercial property management throughout Florida: tenant communications, rent collection, vendors, maintenance, budgets and owner reports. Get a proposal.",
    },
    schema: { name: "Commercial property management in Florida", serviceType: "Commercial property management" },
    hero: {
      eyebrow: "Commercial property management",
      h1: "Commercial property management that keeps owners in control",
      lede: "Keep ownership priorities connected to daily operations. We handle tenants, collections, vendors and maintenance, with agreed spending approvals and regular financial reporting. Our management team prepares a customized proposal based on the property’s requirements.",
      image: "/images/commercial/white-commercial-building.jpg",
      imageAlt: "Landscaped courtyard between modern office buildings",
      bullets: ["Agreed spending approvals", "Regular financial reporting", "Coordinated with leasing"],
      funnelTitle: "Management proposal",
    },
    answer: {
      q: "What does commercial property management include?",
      a: "It covers the operating side of an income property: tenant relations, lease administration, rent and Common Area Maintenance charge collection and reconciliation, vendor oversight, inspections, operating budgets and financial reports. The management agreement sets who approves spending, how often the owner receives reports and how issues are escalated.",
    },
    includes: {
      title: "Services may include",
      intro: "Every agreement is scoped to your property and how involved you want to be.",
      items: [
        "Tenant communications and requests",
        "Rent and Common Area Maintenance (CAM) charge collection",
        "Annual Common Area Maintenance reconciliations",
        "Vendor onboarding and oversight",
        "Maintenance coordination and property inspections",
        "Operating budgets and financial reporting",
        "Lease administration",
        "Coordination with leasing representatives",
      ],
      image: "/images/commercial/glass-office-interior.jpg",
      imageAlt: "Glass-walled office corridor in a managed commercial building",
    },
    steps: {
      title: "How it works",
      items: [
        { title: "Discuss your property", body: "Asset type, tenants, current issues and goals." },
        { title: "Agree on scope", body: "Responsibilities, approvals, reporting and communication in writing." },
        { title: "Operate and report", body: "We run daily operations and report on a set schedule." },
      ],
    },
    faqs: [
      { q: "How are management fees determined?", a: MANAGEMENT_REQUIREMENT },
      { q: "What property types do you manage?", a: "Office, retail, flex and mixed-use properties, plus commercial property owners associations and office parks." },
      { q: "Do I approve expenses?", a: "Yes. Spending approval thresholds are set in the management agreement." },
      { q: "Is commercial property management the same as community association management?", a: "No. Commercial property management serves the owner of an income-producing property and its tenants. Community association management serves an association and its board. In commercial leases, \"CAM\" usually means Common Area Maintenance charges, which are unrelated to a community association manager license." },
      { q: "Do you also handle leasing?", a: "We coordinate with leasing representatives, and Prime 1 Realty can represent the property for leasing if you choose." },
    ],
    related: [LINK.pm, LINK.lease, LINK.owner],
    cta: { title: "Get a commercial management proposal", body: "Scope, reporting and fees in writing.", label: "Request my proposal" },
  },

  ownersRep: {
    path: "/owners-representation",
    category: "owners_representation",
    leadType: "commercial",
    crumbs: [
      { label: "Commercial", href: "/commercial" },
      { label: "Owner's representation", href: "/owners-representation" },
    ],
    meta: {
      title: "Commercial Owner's Representation in Florida | Prime 1 Realty",
      description: "Owner's representation for Florida commercial property owners and investors: advisory on due diligence, development and capital projects, for the owner only.",
    },
    schema: { name: "Owner's representation", serviceType: "Real estate owner's representation" },
    hero: {
      eyebrow: "Owner's representation",
      h1: "An advisor acting solely for the property owner",
      lede: "Owner's representation is an advisory engagement for owners and investors who want an experienced representative managing a defined assignment on their behalf: a complex acquisition, a development or a capital project.",
      image: "/images/commercial/office-building-lobby-evening.jpg",
      imageAlt: "Curved glass office building",
      bullets: ["Acts only for the owner", "Due diligence and consultant coordination", "Budget and schedule reporting to ownership"],
      funnelTitle: "Discuss an assignment",
    },
    answer: {
      q: "What is owner's representation?",
      a: "An owner's representative acts only for the owner on a defined assignment, coordinating the professionals involved and reporting to ownership on cost, schedule and risk. It differs from investment sales brokerage, which markets property for owners. Design, engineering and construction remain the responsibility of the licensed architects, engineers and contractors the owner engages.",
    },
    includes: {
      title: "What owner's representation covers",
      intro: "Scoped in writing for each assignment.",
      items: [
        "Acquisition due diligence management: inspections, title, survey, environmental, leases and estoppels",
        "Coordination of the owner's attorneys, lenders, consultants and inspectors",
        "Capital project oversight: budget tracking, schedule reporting and bid comparisons",
        "Review of contractor proposals and pay applications for the owner's decision",
        "Regular reporting to ownership on cost, schedule and open risks",
        "Design, engineering and construction work remain with licensed professionals engaged by the owner",
      ],
      image: "/images/commercial/white-commercial-building.jpg",
      imageAlt: "Landscaped courtyard between modern office buildings",
    },
    audiences: {
      title: "Who we work with",
      items: [
        { title: "Investors", body: "Representation through complex acquisitions and the capital plan that follows." },
        { title: "Owner-users", body: "A representative for the owner while the business stays focused on operations." },
        { title: "Developers", body: "Coordination and reporting across consultants, contractors and lenders." },
        { title: "Associations and institutions", body: "Structured reporting on capital projects for boards and stakeholders." },
      ],
    },
    steps: {
      title: "How we engage",
      items: [
        { title: "Define the assignment", body: "Objectives, scope, decision authority and reporting." },
        { title: "Assemble the team", body: "The owner's attorneys, consultants and contractors, each in their own role." },
        { title: "Manage and report", body: "Deadlines, budget and schedule tracked and reported to ownership." },
        { title: "Close out", body: "Documentation and handover when the assignment is complete." },
      ],
    },
    faqs: [
      { q: "How is this different from sales and acquisitions?", a: "Sales and acquisitions is brokerage: marketing a property for sale or finding and negotiating a purchase. Owner's representation is an advisory role that manages a defined assignment for the owner, such as due diligence or a capital project." },
      { q: "Do you replace our architect, engineer or contractor?", a: "No. Licensed architects, engineers and contractors remain responsible for design, engineering and construction. We coordinate them and report to the owner." },
      { q: "Do you work throughout Florida?", a: "Yes. Assignments are accepted throughout Florida." },
    ],
    related: [LINK.commercial, LINK.cpm, LINK.acq],
    cta: { title: "Discuss an owner's representation assignment", body: "Confidential, and acting solely for the owner.", label: "Discuss owner's representation" },
  },

  commercial: {
    path: "/commercial",
    category: "commercial",
    leadType: "commercial",
    crumbs: [{ label: "Commercial real estate", href: "/commercial" }],
    meta: {
      title: "Florida Commercial Real Estate Brokerage | Prime 1 Realty",
      description: "Commercial seller representation for South Florida properties, plus commercial property management.",
    },
    schema: { name: "Commercial real estate brokerage in Florida", serviceType: "Commercial real estate brokerage" },
    hero: {
      eyebrow: "Prime 1 Commercial",
      h1: "Commercial real estate for South Florida property owners",
      lede: `${LISTING_REQUIREMENT} We help South Florida owners price and market investment property, evaluate offers and negotiate the sale.`,
      image: "/images/commercial/white-commercial-building.jpg",
      imageAlt: "Commercial office buildings",
      bullets: ["Commercial seller representation", "Pricing and marketing", "Property management"],
      secondary: { label: "Browse commercial listings", href: "/commercial_properties" },
      funnelTitle: "Commercial consultation",
    },
    answer: {
      q: "What commercial real estate services does Prime 1 offer?",
      a: "Prime 1 Realty represents owners selling South Florida commercial properties. Prime 1 Property Management provides commercial property and commercial association management.",
    },
    includes: {
      title: "Representation for every stage of ownership",
      intro: "Pick the service you need now. We stay with you for the next stage.",
      items: [
        "Commercial sales: pricing, marketing, offer review and negotiation",
        "Owner's representation: advisory management of due diligence and capital projects",
        "Commercial property management: tenant relations, lease administration and reporting",
      ],
      image: "/images/commercial/glass-office-interior.jpg",
      imageAlt: "Glass office interior in a commercial building",
    },
    steps: {
      title: "How we work with commercial clients",
      items: [
        { title: "Clarify objectives", body: "Sale timing, asset details and the owner’s goals." },
        { title: "Build the strategy", body: "Market data, comparable deals and a clear plan." },
        { title: "Execute and close", body: "Negotiation, due diligence and closing coordination." },
      ],
    },
    faqs: [
      { q: "What areas do you cover for commercial listings?", a: LISTING_COVERAGE },
      { q: "Where do your commercial listings come from?", a: "Our commercial listings are published through our Buildout platform and show properties that Prime 1 Realty represents. Property inquiries can be directed to the listing contact." },
      { q: "Which property types do you work with?", a: "Office, retail, industrial and flex, multifamily, mixed-use, hospitality and land." },
      { q: "How are commercial listing opportunities evaluated?", a: LISTING_REQUIREMENT },
    ],
    related: [LINK.acq, LINK.cpm, LINK.owner],
    cta: { title: "Discuss a commercial assignment", body: "A confidential conversation about your objectives.", label: "Start the conversation" },
  },

  commercialProps: {
    path: "/commercial_properties",
    category: "commercial_listings",
    leadType: "commercial",
    crumbs: [
      { label: "Commercial", href: "/commercial" },
      { label: "Commercial properties", href: "/commercial_properties" },
    ],
    meta: {
      title: "Florida Commercial Properties for Sale & Lease | Prime 1",
      description: "Browse the commercial properties listed by Prime 1 Realty for sale or lease in Florida.",
    },
    schema: { name: "Prime 1 commercial listings", serviceType: "Commercial property sales and leasing" },
    hero: {
      eyebrow: "Commercial inventory",
      h1: "Commercial properties for sale and lease in Florida",
      lede: "Browse properties listed by Prime 1 Realty. For a question or a showing, contact the advisor on the individual listing.",
      image: "/images/commercial/office-building-lobby-evening.jpg",
      imageAlt: "Curved glass office building",
      bullets: ["Office, retail, industrial, multifamily, land", "Sale and lease", "Listings published through Buildout"],
      funnelTitle: "List your commercial property",
    },
    answer: {
      q: "How do I inquire about a Prime 1 commercial listing?",
      a: "Open the property to see its details and the advisor representing the owner.",
    },
    includes: {
      title: "Property types we represent",
      intro: "Commercial property types listed by Prime 1 Realty.",
      items: ["Office and medical office", "Retail and restaurant", "Industrial, warehouse and flex", "Multifamily (5+ units) and mixed-use", "Hospitality", "Land and redevelopment sites"],
      image: "/images/commercial/white-commercial-building.jpg",
      imageAlt: "Modern office buildings around a landscaped courtyard",
    },
    steps: {
      title: "How it works",
      items: [
        { title: "Open a listing", body: "Review the property details, photos and documents." },
        { title: "Reach the listing advisor", body: "Use the property’s contact details for questions and showings." },
        { title: "Submit an offer", body: "The listing advisor presents offers to the owner." },
      ],
    },
    faqs: [
      { q: "What listings appear on this page?", a: "Commercial properties represented by Prime 1 Realty, published through our Buildout platform. They are not a complete inventory of Florida commercial property." },
    ],
    related: [LINK.commercial, LINK.acq, LINK.lease],
    cta: { title: "List your commercial property", body: "Request a consultation about pricing, marketing and bringing your property to market.", label: "Request a seller consultation" },
  },

  acquisitions: {
    path: "/sales_acquisitions",
    category: "sales_acquisitions",
    leadType: "commercial",
    crumbs: [
      { label: "Commercial", href: "/commercial" },
      { label: "Sales & acquisitions", href: "/sales_acquisitions" },
    ],
    meta: {
      title: "Sell South Florida Commercial Property | Prime 1 Realty",
      description: "Seller representation for South Florida commercial and investment properties.",
    },
    schema: { name: "Commercial property seller representation", serviceType: "Commercial real estate seller representation" },
    hero: {
      eyebrow: "Commercial seller representation",
      h1: "Sell your South Florida commercial property",
      lede: "Prime 1 Realty represents commercial property owners throughout South Florida, including Miami-Dade, Broward, Palm Beach, Martin and St. Lucie counties, with a tailored disposition strategy, pricing guidance, professional presentation, qualified buyer outreach and transaction oversight.",
      image: "/images/rent/apartment-building-balconies.jpg",
      imageAlt: "Apartment building with balconies at sunset",
      bullets: ["Rent roll & operating statement review", "Pricing with comparable sales", "Due diligence & closing coordination"],
      funnelTitle: "Commercial seller consultation",
    },
    answer: {
      q: "How do you price a commercial or investment property?",
      a: "Pricing starts with income: the rent roll, operating expenses and the resulting net operating income. That is compared with recent sales of similar properties and current market cap rates, then adjusted for condition, lease terms and upside.",
    },
    includes: {
      title: "Services include",
      intro: "For owners selling commercial and investment real estate.",
      items: [
        "Comparable sales and market analysis",
        "Rent roll and operating statement review",
        "Pricing strategy",
        "Marketing and offering materials",
        "Tours and offer review",
        "Negotiations, due diligence and closing coordination",
      ],
      image: "/images/commercial/office-building-lobby-evening.jpg",
      imageAlt: "Curved glass office building",
    },
    audiences: {
      title: "Who we represent",
      items: [
        { title: "Commercial owners", body: "Prepare the rent roll, financials and property records for a more informed pricing and marketing process." },
        { title: "For sellers", body: "Positioning, documentation and marketing that bring qualified buyers and strong terms." },
      ],
    },
    steps: {
      title: "Our process",
      items: [
        { title: "Define the objective", body: "Sale timing, pricing goals and transaction priorities." },
        { title: "Analyze", body: "Income, expenses, comparable sales and risk." },
        { title: "Transact", body: "Negotiate, complete due diligence and close." },
      ],
    },
    faqs: [
      { q: "How are commercial listing opportunities evaluated?", a: LISTING_REQUIREMENT },
      { q: "Where does Prime 1 represent commercial sellers?", a: LISTING_COVERAGE },
      { q: "Can Prime 1 list a medical office or an industrial property in South Florida?", a: "Owners of medical office, office, retail, industrial, mixed-use and other commercial assets can request a seller consultation. We review the address, property records, timing and market before proposing a listing strategy." },
      { q: "What documents should a seller prepare?", a: "A current rent roll, 12–24 months of operating statements, leases, service contracts and any recent inspection or capital improvement records." },
    ],
    related: [LINK.commercial, LINK.cpm],
    cta: { title: "Discuss selling your property", body: "Confidential, data-driven and focused on your objectives.", label: "Talk to a commercial broker" },
  },

};
