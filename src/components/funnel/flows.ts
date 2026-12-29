import type { LeadType } from "@/lib/meta";
import { LISTING_COUNTIES, LISTING_COUNTY_FIELD, LISTING_COVERAGE, RESIDENTIAL_LISTING_COUNTIES, RESIDENTIAL_LISTING_COVERAGE, LISTING_VALUE_FIELD, LISTING_VALUES, LISTING_REQUIREMENT, MANAGEMENT_FEE_FIELD } from "@/content/lead-qualification";

export type IconName = "sell" | "buy" | "rent" | "management" | "commercial" | "careers" | "valuation";

export type Option = { label: string; hint?: string; icon?: IconName; value?: string; next?: FlowKey };

export type Step =
  | { id: string; kind: "choice"; question: string; help?: string; options: Option[]; belowMinimumMessage?: string }
  | { id: string; kind: "text"; question: string; help?: string; placeholder: string; inputMode?: "text" | "numeric"; autoComplete?: string; optional?: boolean };

/** A question flow. Most map 1:1 to a lead type; commercialPM is its own flow that submits as a management lead. */
export type IntakeLeadType = Exclude<LeadType, "buy" | "rent" | "investor" | "contact">;
export type FlowKey = IntakeLeadType | "commercialPM";
export type FlowId = FlowKey | "start";

export type Flow = {
  id: FlowId;
  leadType: IntakeLeadType;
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
};
const managementFee: Step = {
  id: "managementFee", kind: "text", question: MANAGEMENT_FEE_FIELD,
  help: "If known, share the current fee or leave this blank. Our proposal is based on the property’s requirements.", placeholder: "Current fee, if known", optional: true,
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
    { label: "Sell commercial property", hint: "South Florida investment property sales", icon: "commercial", next: "commercial" },
    { label: "Sell my home", hint: "Tampa Bay and South Florida seller representation", icon: "sell", next: "sell" },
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
  management: {
    id: "management",
    leadType: "management",
    contactTitle: "Where should we send your management proposal?",
    contactNote: "Our management team reviews your property details and replies, usually within one business day.",
    submitLabel: "Request my proposal",
    steps: [
      { id: "propertyType", kind: "choice", question: "What do you need managed?", options: [{ label: "HOA / homeowners association" }, { label: "Condo association" }, { label: "Commercial owners' association / office park" }, { label: "Rental portfolio" }] },
      { id: "size", kind: "choice", question: "How many units or doors?", options: [{ label: "Under 10" }, { label: "10–49" }, { label: "50–149" }, { label: "150+" }] },
      { id: "situation", kind: "choice", question: "What's your current situation?", options: [{ label: "Self-managing, need help" }, { label: "Unhappy with current manager" }, { label: "New property or new board" }, { label: "Comparing options" }] },
      { id: "location", kind: "text", question: "Where in Florida is the property?", help: "City, county or community name.", placeholder: "e.g. Fort Myers or Sunset Bay HOA" },
      managementFee,
    ],
  },
  commercialPM: {
    id: "commercialPM",
    leadType: "management",
    contactTitle: "Where should we send your commercial management proposal?",
    contactNote: "Our property management team reviews your building details and replies, usually within one business day.",
    submitLabel: "Request my proposal",
    steps: [
      { id: "propertyType", kind: "choice", question: "What type of commercial property needs management?", options: [{ label: "Office" }, { label: "Retail / shopping center" }, { label: "Industrial / flex / warehouse" }, { label: "Medical office" }, { label: "Mixed-use" }, { label: "Commercial owners' or condo association" }] },
      { id: "size", kind: "text", question: "What is the size of the property or portfolio?", help: "Include the number of buildings and approximate total square footage.", placeholder: "e.g. 4 buildings and 280,000 sq. ft." },
      { id: "situation", kind: "choice", question: "What's your current situation?", options: [{ label: "Self-managing, need help" }, { label: "Changing management companies" }, { label: "Recently acquired / new building" }, { label: "Comparing options" }] },
      { id: "location", kind: "text", question: "Where in Florida is the property?", help: "City, county or address.", placeholder: "e.g. Tampa or 123 Main St" },
      { id: "renewal", kind: "text", question: "When do you need new management to start?", help: "If you’re changing firms, include the current contract renewal date.", placeholder: "e.g. April 2027", optional: true },
      managementFee,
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
};
