import type { LeadType } from "@/lib/meta";
import { LISTING_COUNTIES, LISTING_COUNTY_FIELD, LISTING_COVERAGE, RESIDENTIAL_LISTING_COUNTIES, RESIDENTIAL_LISTING_COVERAGE, LISTING_VALUE_FIELD, LISTING_VALUES, LISTING_REQUIREMENT, MANAGEMENT_FEE_FIELD, MANAGEMENT_FEES, MANAGEMENT_REQUIREMENT, SELLER_MINIMUM } from "@/content/lead-qualification";

export type IconName = "sell" | "buy" | "rent" | "management" | "commercial" | "careers" | "valuation";

export type Option = { label: string; hint?: string; icon?: IconName; value?: string; next?: FlowKey };

export type Step =
  | { id: string; kind: "choice"; question: string; help?: string; options: Option[]; belowMinimumMessage?: string }
  | { id: string; kind: "text"; question: string; help?: string; placeholder: string; inputMode?: "text" | "numeric"; autoComplete?: string; optional?: boolean };

/** A question flow. Most map 1:1 to a lead type; commercialPM is its own flow that submits as a management lead. */
export type FlowKey = LeadType | "commercialPM";
export type FlowId = FlowKey | "start";

export type Flow = {
  id: FlowId;
  leadType: LeadType;
  /** Title shown on the contact step */
  contactTitle: string;
  contactNote: string;
  submitLabel: string;
  steps: Step[];
};

const timeline: Option[] = [
  { label: "As soon as possible" },
  { label: "1–3 months" },
  { label: "3–6 months" },
  { label: "Just exploring" },
];

const listingValue: Step = {
  id: "listingValue", kind: "choice", question: LISTING_VALUE_FIELD,
  help: LISTING_REQUIREMENT, options: LISTING_VALUES.map((label) => ({ label })),
  belowMinimumMessage: LISTING_REQUIREMENT,
};
const managementFee: Step = {
  id: "managementFee", kind: "choice", question: MANAGEMENT_FEE_FIELD,
  help: MANAGEMENT_REQUIREMENT, options: MANAGEMENT_FEES.map((label) => ({ label })),
  belowMinimumMessage: MANAGEMENT_REQUIREMENT,
};
const listingCounty: Step = {
  id: "listingCounty", kind: "choice", question: LISTING_COUNTY_FIELD,
  help: LISTING_COVERAGE,
  options: [...LISTING_COUNTIES, "Another county"].map((label) => ({ label })),
};
const residentialListingCounty: Step = {
  ...listingCounty,
  help: RESIDENTIAL_LISTING_COVERAGE,
  options: [...RESIDENTIAL_LISTING_COUNTIES, "Another county"].map((label) => ({ label })),
};
const ownerRole: Step = {
  id: "ownerRole", kind: "choice", question: "What is your role?",
  options: [{ label: "Property owner" }, { label: "Authorized representative" }, { label: "Listing agent or referral partner" }],
};

export const START: Step = {
  id: "goal",
  kind: "choice",
  question: "What can we help you with?",
  help: "Pick one. Takes about 60 seconds.",
  options: [
    { label: "Sell commercial property", hint: `South Florida sales from ${SELLER_MINIMUM}`, icon: "commercial", next: "commercial" },
    { label: "Sell my home", hint: `Tampa Bay and South Florida homes from ${SELLER_MINIMUM}`, icon: "sell", next: "sell" },
    { label: "Association management", hint: "HOA & condo associations", icon: "management", next: "management" },
    { label: "Commercial property management", hint: "Office, retail, industrial & medical buildings", icon: "management", next: "commercialPM" },
  ],
};

export const FLOWS: Record<FlowKey, Flow> = {
  sell: {
    id: "sell",
    leadType: "sell",
    contactTitle: "Where should we send your property analysis?",
    contactNote: "No obligation to list. Prepared by a licensed Prime 1 professional.",
    submitLabel: "Get my property analysis",
    steps: [
      listingValue,
      residentialListingCounty,
      ownerRole,
      { id: "address", kind: "text", question: "What's the property address?", help: "We use the address to review recent comparable sales nearby.", placeholder: "Street address, city", autoComplete: "street-address" },
      { id: "propertyType", kind: "choice", question: "What type of property is it?", options: [{ label: "Single-family home" }, { label: "Condo or townhome" }, { label: "Multifamily (2–4 units)" }, { label: "Land or other" }] },
      { id: "timeline", kind: "choice", question: "When would you like to sell?", options: timeline },
    ],
  },
  valuation: {
    id: "valuation",
    leadType: "valuation",
    contactTitle: "Where should we send your home value report?",
    contactNote: "A broker-prepared value range, not an automated guess. No obligation.",
    submitLabel: "Send my home value",
    steps: [
      listingValue,
      residentialListingCounty,
      ownerRole,
      { id: "address", kind: "text", question: "What's your home's address?", help: "Your report compares it with recent nearby sales.", placeholder: "Street address, city", autoComplete: "street-address" },
      { id: "beds", kind: "choice", question: "How many bedrooms?", options: [{ label: "1–2" }, { label: "3" }, { label: "4" }, { label: "5+" }] },
      { id: "condition", kind: "choice", question: "How would you describe its condition?", options: [{ label: "Move-in ready / updated" }, { label: "Good, some dated areas" }, { label: "Needs work" }, { label: "Not sure" }] },
      { id: "timeline", kind: "choice", question: "Are you thinking about selling?", options: [{ label: "Yes, within 3 months" }, { label: "Yes, within a year" }, { label: "Maybe, depends on the number" }, { label: "No, just curious" }] },
    ],
  },
  buy: {
    id: "buy",
    leadType: "buy",
    contactTitle: "Who should we send matching homes to?",
    contactNote: "We'll send homes that fit and set up a quick call if you'd like.",
    submitLabel: "Start my home search",
    steps: [
      { id: "area", kind: "text", question: "Where in Florida are you looking?", help: "City, county or area. Anywhere in Florida.", placeholder: "e.g. Miami or Orlando" },
      { id: "price", kind: "choice", question: "What price range?", options: [{ label: "Under $350K" }, { label: "$350K–$600K" }, { label: "$600K–$1M" }, { label: "$1M+" }] },
      { id: "financing", kind: "choice", question: "How are you planning to pay?", options: [{ label: "Pre-approved already" }, { label: "Need a lender" }, { label: "Paying cash" }, { label: "Not sure yet" }] },
      { id: "timeline", kind: "choice", question: "When do you want to move?", options: timeline },
    ],
  },
  rent: {
    id: "rent",
    leadType: "rent",
    contactTitle: "How can we reach you about rentals?",
    contactNote: "We'll share available homes that match and how to apply.",
    submitLabel: "Find my rental",
    steps: [
      { id: "area", kind: "text", question: "Where in Florida do you want to live?", help: "City, county or area.", placeholder: "e.g. Naples or St. Pete" },
      { id: "beds", kind: "choice", question: "How many bedrooms?", options: [{ label: "Studio / 1" }, { label: "2" }, { label: "3" }, { label: "4+" }] },
      { id: "budget", kind: "choice", question: "Monthly budget?", options: [{ label: "Under $1,800" }, { label: "$1,800–$2,500" }, { label: "$2,500–$3,500" }, { label: "$3,500+" }] },
      { id: "moveDate", kind: "choice", question: "When do you need to move in?", options: [{ label: "Within 30 days" }, { label: "1–2 months" }, { label: "2+ months" }, { label: "Just looking" }] },
    ],
  },
  management: {
    id: "management",
    leadType: "management",
    contactTitle: "Where should we send your management proposal?",
    contactNote: "Our management team reviews your property details and replies, usually within one business day.",
    submitLabel: "Request my proposal",
    steps: [
      managementFee,
      { id: "propertyType", kind: "choice", question: "What do you need managed?", options: [{ label: "HOA / homeowners association" }, { label: "Condo association" }, { label: "Commercial owners' association / office park" }, { label: "Rental portfolio" }] },
      { id: "size", kind: "choice", question: "How many units or doors?", options: [{ label: "Under 10" }, { label: "10–49" }, { label: "50–149" }, { label: "150+" }] },
      { id: "situation", kind: "choice", question: "What's your current situation?", options: [{ label: "Self-managing, need help" }, { label: "Unhappy with current manager" }, { label: "New property or new board" }, { label: "Comparing options" }] },
      { id: "location", kind: "text", question: "Where in Florida is the property?", help: "City, county or community name.", placeholder: "e.g. Fort Myers or Sunset Bay HOA" },
    ],
  },
  commercialPM: {
    id: "commercialPM",
    leadType: "management",
    contactTitle: "Where should we send your commercial management proposal?",
    contactNote: "Our property management team reviews your building details and replies, usually within one business day.",
    submitLabel: "Request my proposal",
    steps: [
      managementFee,
      { id: "propertyType", kind: "choice", question: "What type of commercial property needs management?", options: [{ label: "Office" }, { label: "Retail / shopping center" }, { label: "Industrial / flex / warehouse" }, { label: "Medical office" }, { label: "Mixed-use" }, { label: "Commercial owners' or condo association" }] },
      { id: "size", kind: "text", question: "What is the size of the property or portfolio?", help: "Include the number of buildings and approximate total square footage.", placeholder: "e.g. 4 buildings and 280,000 sq. ft." },
      { id: "situation", kind: "choice", question: "What's your current situation?", options: [{ label: "Self-managing, need help" }, { label: "Changing management companies" }, { label: "Recently acquired / new building" }, { label: "Comparing options" }] },
      { id: "location", kind: "text", question: "Where in Florida is the property?", help: "City, county or address.", placeholder: "e.g. Tampa or 123 Main St" },
      { id: "renewal", kind: "text", question: "When do you need new management to start?", help: "If you’re changing firms, include the current contract renewal date.", placeholder: "e.g. April 2027", optional: true },
    ],
  },
  commercial: {
    id: "commercial",
    leadType: "commercial",
    contactTitle: "Who should we contact about the sale?",
    contactNote: "We review the property and your timing before discussing a listing.",
    submitLabel: "Request a seller consultation",
    steps: [
      listingValue,
      listingCounty,
      ownerRole,
      { id: "location", kind: "text", question: "What's the property address?", placeholder: "Street address, city", autoComplete: "street-address" },
      { id: "assetType", kind: "choice", question: "What type of property?", options: [{ label: "Office" }, { label: "Medical office" }, { label: "Retail" }, { label: "Industrial / flex" }, { label: "Multifamily / mixed-use" }, { label: "Land" }, { label: "Portfolio or other commercial property" }] },
      { id: "timeline", kind: "choice", question: "What's your timeline?", options: timeline },
    ],
  },
  investor: {
    id: "investor",
    leadType: "investor",
    contactTitle: "Who should our office contact?",
    contactNote: "Confidential. Our office reviews your criteria and follows up, usually within one business day.",
    submitLabel: "Send my investor inquiry",
    steps: [
      { id: "goal", kind: "choice", question: "What are you looking to do?", options: [{ label: "Buy an apartment building" }, { label: "Buy commercial property" }, { label: "Grow an existing portfolio" }, { label: "Have a building I own managed" }] },
      { id: "assetType", kind: "choice", question: "What type of property?", options: [{ label: "Apartment building (5+ units)" }, { label: "Small multifamily (2–4 units)" }, { label: "Retail / shopping center" }, { label: "Office or medical office" }, { label: "Industrial / flex" }, { label: "Open to options" }] },
      { id: "budget", kind: "choice", question: "What's your approximate purchase budget?", options: [{ label: "Under $1 million" }, { label: "$1–3 million" }, { label: "$3–10 million" }, { label: "Over $10 million" }, { label: "Not sure yet" }] },
      { id: "location", kind: "text", question: "Which parts of Florida?", help: "Cities, counties or regions. Anywhere in Florida.", placeholder: "e.g. Tampa Bay, Orlando, South Florida" },
      { id: "timeline", kind: "choice", question: "What's your timeline?", options: timeline },
    ],
  },
  careers: {
    id: "careers",
    leadType: "careers",
    contactTitle: "How can our broker reach you?",
    contactNote: "Confidential conversation with the Broker of Record.",
    submitLabel: "Talk about joining Prime 1",
    steps: [
      { id: "license", kind: "choice", question: "Are you a licensed Florida agent?", options: [{ label: "Yes, active license" }, { label: "Licensed, currently inactive" }, { label: "In pre-licensing" }] },
      { id: "focus", kind: "choice", question: "What's your focus?", options: [{ label: "Residential" }, { label: "Commercial" }, { label: "Property / association management" }] },
      { id: "volume", kind: "choice", question: "Transactions in the last 12 months?", options: [{ label: "0–5" }, { label: "6–15" }, { label: "16–30" }, { label: "30+" }] },
    ],
  },
  contact: {
    id: "contact",
    leadType: "contact",
    contactTitle: "How can we reach you?",
    contactNote: "We reply, usually within one business day.",
    submitLabel: "Send message",
    steps: [
      { id: "topic", kind: "choice", question: "What is this about?", options: [{ label: "Selling" }, { label: "Buying or renting" }, { label: "Management" }, { label: "Something else" }] },
    ],
  },
};
