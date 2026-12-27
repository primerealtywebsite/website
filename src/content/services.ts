import { LISTING_COVERAGE, RESIDENTIAL_LISTING_COVERAGE, LISTING_REQUIREMENT, MANAGEMENT_REQUIREMENT, TAMPA_COMMERCIAL_CAM_PATH } from "@/content/lead-qualification";
import { idx, site } from "@/config/site";
import type { LeadType, StandardEvent } from "@/lib/meta";
import type { FlowKey } from "@/components/funnel/flows";
import type { Faq } from "@/components/sections/Blocks";

export type ServicePageData = {
  path: string;
  category: string;
  leadType: LeadType;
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
  buy: { label: "Buy a home in Florida", href: "/residential", desc: "Buyer representation" },
  rent: { label: "Find a rental", href: "/rent", desc: "Homes and condos for rent" },
  pm: { label: "HOA & property management", href: "/property_management", desc: "Licensed CAM firm" },
  tampaCommercialCAM: { label: "Tampa Bay commercial association management", href: TAMPA_COMMERCIAL_CAM_PATH, desc: "Commercial condominium and property owners’ associations" },
  cpm: { label: "Commercial property management", href: "/commercial_property_management", desc: "Operations and reporting" },
  owner: { label: "Owner's representation", href: "/owners-representation", desc: "Protect your project" },
  commercial: { label: "Commercial real estate", href: "/commercial", desc: "Commercial sales and property management" },
  acq: { label: "Sell commercial property", href: "/sales_acquisitions", desc: "Commercial seller representation" },
  lease: { label: "Leasing & tenant representation", href: "/tenant_buyer_representation", desc: "Find space for your business" },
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

  buy: {
    path: "/residential",
    category: "buy",
    leadType: "buy",
    crumbs: [{ label: "Buy a home", href: "/residential" }],
    meta: {
      title: "Florida Homes for Sale & Buyer Agent | Prime 1 Realty",
      description: "Buying a home in Florida? Search MLS listings and get a buyer agent who checks flood and insurance costs and negotiates price, inspections and closing.",
    },
    schema: { name: "Home buyer representation in Florida", serviceType: "Real estate buyer representation" },
    hero: {
      eyebrow: "Buy with Prime 1",
      h1: "Florida homes for sale, with a buyer agent on your side",
      lede: "Buyer representation for Florida homes and condominiums: property search, review of flood, insurance and association considerations, informed negotiation and transaction oversight through closing.",
      image: "/images/buy/florida-pool-home-at-dusk.jpg",
      imageAlt: "Modern Florida home with a swimming pool and patio",
      bullets: ["MLS listing search", "Flood, insurance and association review", "Buyer representation throughout Florida"],
      secondary: { label: "Search homes for sale", href: idx.search, custom: "HomeSearchClick", params: { search_type: "buy" } },
      funnelTitle: "Personalized home search",
    },
    answer: {
      q: "How does buying a home in Florida work?",
      a: "Get pre-approved so you know your budget, then tour homes that match your area and must-haves. Before you offer, check the flood zone, insurance cost, HOA or CDD fees and the roof's age, since these change your monthly cost in Florida. Your agent writes the offer, negotiates inspection repairs and coordinates closing.",
    },
    includes: {
      title: "What does a buyer agent do for you?",
      intro: "Professional representation from search through closing.",
      items: [
        "Homes that match your budget, area and must-haves",
        "Flood zone, insurance, HOA and CDD fee review before you offer",
        "Comparable sales so you know what to offer",
        "Offer writing, negotiation and contingency strategy",
        "Inspection, appraisal and repair negotiations",
        "Closing coordination with your lender and title company",
      ],
      image: "/images/buy/modern-kitchen-island.jpg",
      imageAlt: "Modern kitchen with island seating and pendant lights",
    },
    audiences: {
      title: "Who we help buy",
      items: [
        { title: "First-time buyers", body: "A plain-language walk through budget, offers and closing costs." },
        { title: "Relocating to Florida", body: "Video tours, neighborhood guidance and remote closing options." },
        { title: "Move-up buyers", body: "Time your purchase with the sale of your current home." },
        { title: "Investors", body: "Rental comps, HOA rental rules and property management under one roof." },
      ],
    },
    steps: {
      title: "How buying with Prime 1 works",
      items: [
        { title: "Share your criteria", body: "Area, price range, financing and timing. Takes a minute." },
        { title: "Get matched homes", body: "We send listings that fit and set up tours, in person or by video." },
        { title: "Offer and negotiate", body: "We price your offer with comparable sales and negotiate terms and repairs." },
        { title: "Close and move in", body: "We coordinate lender, appraisal, title and final walkthrough." },
      ],
    },
    faqs: [
      { q: "Do I need to be pre-approved before touring homes?", a: "It is strongly recommended. A pre-approval sets your budget and makes your offer stronger. If you need a lender, we can share options." },
      { q: "Why do flood zones and insurance matter so much in Florida?", a: "Insurance premiums and flood coverage can change a monthly payment significantly. We help you review flood zone information and roof age before you offer and recommend obtaining insurance quotes early." },
      { q: "What is a CDD fee?", a: "A Community Development District fee pays for infrastructure in some newer Florida communities. It usually appears on the property tax bill, in addition to any HOA dues." },
      { q: "Can I see homes from out of state?", a: "Yes. We offer live video tours and can coordinate remote or mail-away closings with the title company." },
      { q: "Do you show homes listed by other brokerages?", a: "Yes. As a buyer's agent we can show and negotiate on homes listed on the MLS, regardless of the listing brokerage." },
    ],
    related: [LINK.fin, LINK.value, LINK.tampa],
    cta: { title: "Find the right home without the guesswork", body: "Tell us what you want. We'll send homes that fit.", label: "Start my home search" },
  },

  rent: {
    path: "/rent",
    category: "rent",
    leadType: "rent",
    crumbs: [{ label: "Rent a home", href: "/rent" }],
    meta: {
      title: "Homes & Condos for Rent in Florida | Prime 1 Realty",
      description: "Residential leasing in Florida: share your area, bedrooms and budget; a Prime 1 agent helps you find and lease a home. Apply online for homes Prime 1 manages.",
    },
    schema: { name: "Rental home search in Florida", serviceType: "Residential leasing" },
    hero: {
      eyebrow: "Rent with Prime 1",
      h1: "Find a home or condo to rent in Florida",
      lede: "Tell us where you want to live, how many bedrooms and your budget. A Prime 1 agent helps you find a rental and negotiate the lease. Homes managed by Prime 1 use our online application and resident portal.",
      image: "/images/rent/modern-apartment-building.jpg",
      imageAlt: "Modern apartment building with balconies",
      bullets: ["Rental search with a licensed agent", "Lease review and negotiation", "Online applications for Prime 1-managed homes"],
      secondary: { label: "Apply for a Prime 1-managed home", href: site.portals.rentalApplication, custom: "RentalApplicationClick", params: { type: "rental_application" } },
      funnelTitle: "Rental match",
    },
    answer: {
      q: "How do I rent a home through Prime 1?",
      a: "Share your area, bedrooms, budget and move-in date. A Prime 1 agent sends matching rentals and schedules viewings. For homes managed by Prime 1, you apply online through our portal; for homes managed by other owners or companies, the agent helps you with that landlord's application.",
    },
    includes: {
      title: "What renting with Prime 1 looks like",
      intro: "A straightforward process from application to move-in.",
      items: [
        "Rentals matched to your area, size and budget",
        "Viewings and lease review",
        "For Prime 1-managed homes: online application, rent payments and maintenance requests through the resident portal",
        "For other homes: help with the landlord's application and lease terms",
      ],
      image: "/images/rent/new-tenant-receiving-keys.jpg",
      imageAlt: "New tenant holding the keys to a rental home",
    },
    steps: {
      title: "How to rent with Prime 1",
      items: [
        { title: "Tell us what you need", body: "Area, bedrooms, budget and move-in date." },
        { title: "Tour and apply", body: "View matching homes, then apply online in minutes." },
        { title: "Sign and move in", body: "Sign your lease, set up utilities and get your keys." },
      ],
    },
    faqs: [
      { q: "How do I apply for a rental?", a: "For homes managed by Prime 1, apply online through our portal. For homes managed by other landlords, your Prime 1 agent will explain that landlord's application process." },
      { q: "What documents do I need?", a: "Typically a government-issued ID, proof of income and contact details for rental history. The resident criteria lists the full requirements." },
      { q: "Do you allow pets?", a: "Pet policies vary by property. For homes managed by Prime 1, all applicants, including those without pets, complete the pet screening form." },
      { q: "How do I pay rent once I move in?", a: "If Prime 1 manages your home, rent is paid online through the resident portal, where you can also submit maintenance requests. Otherwise, your landlord or its manager sets the payment method." },
    ],
    related: [LINK.resident, LINK.buy, LINK.pm],
    cta: { title: "Find your next rental", body: "Tell us what you need and we'll match you with available homes.", label: "Find my rental" },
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
      a: "An owner's representative acts only for the owner on a defined assignment, coordinating the professionals involved and reporting to ownership on cost, schedule and risk. It differs from investment sales brokerage, which markets a property or finds one to buy. Design, engineering and construction remain the responsibility of the licensed architects, engineers and contractors the owner engages.",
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
      description: "Office, retail, industrial, multifamily and land for sale or lease in Florida. Browse listings or share your criteria for off-market options.",
    },
    schema: { name: "Commercial property search", serviceType: "Commercial property sales and leasing" },
    hero: {
      eyebrow: "Commercial inventory",
      h1: "Commercial properties for sale and lease in Florida",
      lede: "Browse properties represented by Prime 1 Realty, or share your criteria and our commercial team will research the market for options that fit, including properties that are not widely marketed.",
      image: "/images/commercial/office-building-lobby-evening.jpg",
      imageAlt: "Curved glass office building",
      bullets: ["Office, retail, industrial, multifamily, land", "Sale and lease", "Listings published through Buildout"],
      funnelTitle: "Property criteria",
    },
    answer: {
      q: "How do I find commercial property in Florida?",
      a: "Start with your criteria: property type, size, location, budget or rent, and timing. Public listings show part of the market. A commercial broker adds comparable deals, owner outreach and lease or purchase negotiation, which matters most when the right space is not listed.",
    },
    includes: {
      title: "Property types we represent",
      intro: "For buyers, sellers, landlords and tenants.",
      items: ["Office and medical office", "Retail and restaurant", "Industrial, warehouse and flex", "Multifamily (5+ units) and mixed-use", "Hospitality", "Land and redevelopment sites"],
      image: "/images/commercial/white-commercial-building.jpg",
      imageAlt: "Modern office buildings around a landscaped courtyard",
    },
    steps: {
      title: "How it works",
      items: [
        { title: "Share your criteria", body: "Type, size, location and budget." },
        { title: "Review matches", body: "Listed and off-market options with comparable data." },
        { title: "Tour and negotiate", body: "We negotiate price or lease terms on your behalf." },
      ],
    },
    faqs: [
      { q: "What listings appear on this page?", a: "Commercial properties represented by Prime 1 Realty, published through our Buildout platform. They are not a complete inventory of Florida commercial property." },
      { q: "Are all available commercial properties listed online?", a: "No. Some owners sell or lease quietly. Sharing your criteria lets us look beyond public listings." },
      { q: "Do you represent tenants as well as buyers?", a: "Yes. See leasing and tenant representation for businesses looking for space." },
    ],
    related: [LINK.commercial, LINK.acq, LINK.lease],
    cta: { title: "Tell us what you're looking for", body: "We'll send matching properties, listed and off-market.", label: "Share my criteria" },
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

  tenantRep: {
    path: "/tenant_buyer_representation",
    category: "tenant_representation",
    leadType: "commercial",
    crumbs: [
      { label: "Commercial", href: "/commercial" },
      { label: "Leasing & tenant representation", href: "/tenant_buyer_representation" },
    ],
    meta: {
      title: "Florida Commercial Leasing & Tenant Representation | Prime 1",
      description: "Find office, retail or industrial space in Florida. Tenant representation covers requirements, searches, tours, occupancy costs and lease negotiation.",
    },
    schema: { name: "Commercial leasing and tenant representation", serviceType: "Tenant representation" },
    hero: {
      eyebrow: "Leasing & tenant representation",
      h1: "Find space that supports your business",
      lede: "Whether you are opening, expanding or relocating, we define what you need, search the market, schedule tours and negotiate lease or purchase terms that fit your budget.",
      image: "/images/commercial/glass-office-interior.jpg",
      imageAlt: "Bright glass-walled office space available for lease",
      bullets: ["Requirements & location planning", "Occupancy cost comparison", "Lease and renewal negotiation"],
      funnelTitle: "Space search",
    },
    answer: {
      q: "What does a tenant representative do?",
      a: "A tenant representative works for the business, not the landlord. They define your space requirements, find options, compare the full occupancy cost of each (rent, operating expenses, build-out), and negotiate lease terms, concessions and renewal options in your favor.",
    },
    includes: {
      title: "Services include",
      intro: "From the first requirement list to move-in.",
      items: [
        "Requirements and location planning",
        "Property searches, listed and off-market",
        "Tour scheduling and comparisons",
        "Review of total occupancy costs",
        "Lease and purchase negotiations",
        "Relocation and renewal planning",
        "Milestone coordination through move-in",
      ],
      image: "/images/commercial/white-commercial-building.jpg",
      imageAlt: "Modern office buildings around a landscaped courtyard",
    },
    steps: {
      title: "How it works",
      items: [
        { title: "Define needs", body: "Size, location, budget, timing and must-haves." },
        { title: "Search and tour", body: "Shortlist, tour and compare true costs." },
        { title: "Negotiate and move", body: "Lease terms, concessions and move-in milestones." },
      ],
    },
    faqs: [
      { q: "When should I start looking for new space?", a: "For most businesses, 9–12 months before your current lease ends, and earlier for larger spaces or build-outs." },
      { q: "Can you help me renew my current lease?", a: "Yes. Knowing your alternatives gives you leverage when negotiating a renewal." },
    ],
    related: [LINK.commercial, LINK.acq, LINK.cpm],
    cta: { title: "Find the right space for your business", body: "Tell us what you need. We'll handle the search and negotiation.", label: "Find my space" },
  },
  /**
   * Investor services (6 Dec 2026, the user's request). Written as BROKERAGE + MANAGEMENT for investors who buy and own
   * property themselves. Prime 1 is not a fund: never add pooled investment, "safe money", projected returns or
   * guaranteed income here without securities counsel and Antony's written approval. Inquiries go to admin@ (Antony) with Jennifer copied.
   */
  investor: {
    path: "/investor",
    category: "commercial",
    leadType: "investor",
    crumbs: [{ label: "Commercial real estate", href: "/commercial" }, { label: "Investors", href: "/investor" }],
    meta: {
      title: "Florida Multifamily & Commercial Investment Property | Prime 1",
      description: "Buy income-producing apartment buildings and commercial property in Florida. Prime 1 handles the search, purchase, leasing and management after closing.",
    },
    schema: { name: "Real estate investor services in Florida", serviceType: "Investment property brokerage and property management" },
    hero: {
      eyebrow: "Prime 1 for investors",
      h1: "Own income-producing Florida real estate while Prime 1 handles the work",
      lede: "For investors who want apartment buildings and commercial property without running them day to day. Prime 1 Realty finds and negotiates the purchase, and after closing we arrange leasing and management with regular reporting to you.",
      image: "/images/commercial/white-commercial-building.jpg",
      imageAlt: "White multi-story commercial building",
      bullets: ["Apartment buildings & commercial property", "Search, purchase, leasing & management", "You own the property, we handle the work"],
      secondary: { label: "Browse commercial listings", href: "/commercial_properties" },
      funnelTitle: "Investor inquiry",
    },
    answer: {
      q: "How does Prime 1 help real estate investors in Florida?",
      a: "Prime 1 Realty represents investors buying apartment buildings and commercial property such as retail centers, office, medical and industrial buildings throughout Florida. We search for properties that match your criteria, review the rent roll, leases and operating statements with you, negotiate the purchase and coordinate closing. After closing, Prime 1 Property Management can manage commercial property, collect rent and CAM charges from business tenants and send you regular owner reports. For apartment buildings, we review management with you property by property. You own the property in your own name or entity.",
    },
    includes: {
      title: "From the first search to the owner report",
      intro: "One team for buying, leasing and running the property, so the plan you bought on is the plan that gets carried out.",
      items: [
        "Property search for apartment buildings, retail, office, medical, industrial/flex and mixed-use property",
        "Rent roll, lease and operating statement review before you make an offer",
        "Offer negotiation, due diligence and closing coordination",
        "Leasing to residents and business tenants",
        "Management after closing: rent and CAM collection, vendors, maintenance and owner reporting",
        "Sale of the property when you decide to sell",
      ],
      image: "/images/commercial/office-building-lobby-evening.jpg",
      imageAlt: "Office building lobby in the evening",
    },
    audiences: {
      title: "Who we work with",
      items: [
        { title: "Investors moving up to larger property", body: "Owners of rental homes or small multifamily ready for an apartment building or a commercial building." },
        { title: "Hands-off and out-of-state owners", body: "Investors who live outside Florida, or outside the U.S., and want a local team to buy, lease and look after the property." },
        { title: "Owners of buildings with business tenants", body: "Retail, office, medical and industrial buildings where leases, CAM charges and tenant relations need steady attention." },
        { title: "Owners growing a portfolio", body: "Investors adding buildings who want acquisitions and management on one consistent plan." },
      ],
    },
    steps: {
      title: "How it works",
      items: [
        { title: "Tell us your criteria", body: "Property type, Florida markets, budget and how involved you want to be." },
        { title: "Review properties and numbers", body: "We bring options and go through the rent roll, leases, expenses and condition with you." },
        { title: "Buy with your advisers", body: "We negotiate and coordinate closing. Your attorney, lender, CPA and title company handle their parts." },
        { title: "Hand over the day-to-day", body: "Leasing, rent collection, vendors and maintenance, with regular reports to you." },
      ],
    },
    faqs: [
      { q: "Does Prime 1 take or pool investors' money?", a: "No. Prime 1 Realty is a licensed real estate brokerage, not an investment fund. You buy and own the property in your own name or entity, and purchase funds go through a title company or closing attorney. Prime 1 does not offer securities or pool investor funds." },
      { q: "Is the income from an apartment or commercial building guaranteed?", a: "No. Rents, vacancies, operating costs, insurance, interest rates and property values change, and real estate can lose value. We show you the numbers and the risks we see; you make each decision with your own financial, legal and tax advisers." },
      { q: "What size of investment do you work with?", a: "Tell us your budget and goals. Each inquiry is reviewed individually." },
      { q: "Can Prime 1 manage the property after I buy it?", a: "Prime 1 Property Management manages commercial property, including retail, office, medical, industrial and mixed-use buildings. For apartment buildings, tell us about the property and we will review management with you." },
      { q: "Can I invest if I live outside Florida?", a: "Yes. The property needs to be in Florida; owners can live anywhere." },
      { q: "What happens after I send an inquiry?", a: "Our office reviews your criteria and follows up, usually within one business day. Your information is kept confidential." },
    ],
    related: [LINK.acq, LINK.cpm, LINK.commercial],
    cta: { title: "Tell us what you want to own", body: "Share your criteria and budget. Inquiries go to our office and are kept confidential.", label: "Start my investor inquiry" },
  },
};
