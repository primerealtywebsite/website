import { TAMPA_COMMERCIAL_CAM_PATH } from "@/content/lead-qualification";
import { idx, site } from "./site";
import type { StandardEvent } from "@/lib/meta";

export type NavLink = { label: string; href: string; desc?: string; event?: StandardEvent; custom?: string; params?: Record<string, string> };
export type NavGroup = { label: string; href: string; items: NavLink[] };

export const NAV: NavGroup[] = [
  {
    label: "Search",
    href: idx.search,
    items: [
      { label: "Search homes for sale", href: idx.search, desc: "Live MLS listings", custom: "HomeSearchClick", params: { search_type: "buy" } },
      { label: "South Florida MLS search", href: "/south-florida-listings", desc: "Homes, rentals and commercial listings" },
      { label: "Mortgage calculator", href: "/financing", desc: "Estimate your monthly payment" },
    ],
  },
  {
    label: "Sell",
    href: "/sell-your-home",
    items: [
      { label: "Sell your home", href: "/sell-your-home", desc: "Private residential listing consultation" },
      { label: "Sell commercial property", href: "/sales_acquisitions", desc: "Confidential investment property consultation" },
    ],
  },
  {
    label: "Rent",
    href: "/rent",
    items: [
      { label: "Find a rental", href: "/rent", desc: "Homes and condos for rent" },
      { label: "Resident services", href: "/resident_services", desc: "Residents of Prime 1-managed homes" },
      { label: "Rental application", href: site.portals.rentalApplication, desc: "Prime 1-managed homes only", custom: "RentalApplicationClick", params: { type: "rental_application" } },
    ],
  },
  {
    label: "Management",
    href: "/property_management",
    items: [
      { label: "Tampa Bay commercial CAM", href: TAMPA_COMMERCIAL_CAM_PATH, desc: "Commercial condominium and property owners’ associations" },
      { label: "Association management", href: "/property_management", desc: "HOA, condominium & commercial associations" },
      { label: "Commercial property management", href: "/commercial_property_management", desc: "Retail, office, medical, industrial & mixed-use" },
      { label: "Rental portfolio management", href: "/property_management#rental-management", desc: "Qualifying residential portfolios" },
      { label: "Request a management proposal", href: "/property_management#start", desc: "Boards and property owners" },
    ],
  },
  {
    label: "Commercial",
    href: "/commercial",
    items: [
      { label: "Commercial real estate", href: "/commercial", desc: "All commercial services" },
      { label: "Commercial properties", href: "/commercial_properties", desc: "Sale, lease & investment" },
      { label: "South Florida MLS search", href: "/south-florida-listings", desc: "Commercial and land listings" },
      { label: "Sell commercial property", href: "/sales_acquisitions", desc: "Commercial seller representation" },
      { label: "Owner's representation", href: "/owners-representation", desc: "Advisory for property owners" },
      { label: "Investors", href: "/investor", desc: "Apartment & commercial investment property" },
    ],
  },
  {
    label: "About",
    href: "/about-us",
    items: [
      { label: "About Prime 1", href: "/about-us" },
      { label: "Our team", href: "/team" },
      { label: "Agent affiliation", href: "/join", desc: "Independent contractor affiliation" },
      { label: "LCAM employment", href: "/employment", desc: "Prime 1 Property Management (W2)" },
      { label: "Real estate insights", href: "/blog" },
      { label: "Contact", href: "/lets-connect" },
    ],
  },
];

export const PORTALS: NavLink[] = [
  { label: "Resident portal", href: site.portals.resident, desc: "Tenants: pay rent, maintenance requests" },
  { label: "Association portal", href: site.portals.association, desc: "Homeowners & boards: assessments, documents" },
  { label: "Rental owner portal", href: site.portals.owner, desc: "Rental owners: Buildium owner sign-in" },
  { label: "Rental application", href: site.portals.rentalApplication, desc: "Apply for a Prime 1 rental" },
  { label: "Agent login (Virtual Office)", href: site.portals.agent, desc: "Affiliated Prime 1 agents" },
];

/** Per-route primary action for the mobile bar and header CTA. Longest prefix wins. */
export const PAGE_CTA: { prefix: string; label: string; href: string; leadType: string }[] = [
  { prefix: "/sell-your-home", label: "Get my free analysis", href: "#start", leadType: "sell" },
  { prefix: "/home-valuation", label: "Get my home value", href: "#start", leadType: "valuation" },
  { prefix: "/residential", label: "Browse listings", href: idx.search, leadType: "buy" },
  { prefix: "/financing", label: "Browse listings", href: idx.search, leadType: "buy" },
  { prefix: "/rent", label: "Find my rental", href: "#start", leadType: "rent" },
  { prefix: "/resident_services", label: "Resident login", href: site.portals.resident, leadType: "rent" },
  { prefix: TAMPA_COMMERCIAL_CAM_PATH, label: "Request a proposal", href: "#start", leadType: "management" },
  { prefix: "/property_management", label: "Request a proposal", href: "#start", leadType: "management" },
  { prefix: "/commercial_property_management", label: "Get a proposal", href: "#start", leadType: "management" },
  { prefix: "/owners-representation", label: "Discuss my project", href: "#start", leadType: "commercial" },
  { prefix: "/commercial", label: "Talk to a broker", href: "#start", leadType: "commercial" },
  { prefix: "/investor", label: "Start my inquiry", href: "#start", leadType: "investor" },
  { prefix: "/sales_acquisitions", label: "Request a seller consultation", href: "#start", leadType: "commercial" },
  { prefix: "/tenant_buyer_representation", label: "Find my space", href: "#start", leadType: "commercial" },
  { prefix: "/join", label: "Apply", href: "#apply", leadType: "careers" },
  { prefix: "/get-started", label: site.bookingConfigured ? "Book a call" : "Get started", href: site.bookingConfigured ? site.bookingUrl : "#start", leadType: "contact" },
  { prefix: "/thank-you", label: site.bookingConfigured ? "Book a call" : "Call us now", href: site.bookingConfigured ? site.bookingUrl : site.phone.href, leadType: "contact" },
  { prefix: "/", label: "Get started", href: "/get-started", leadType: "contact" },
];

export function ctaFor(pathname: string) {
  return PAGE_CTA.filter((c) => (c.prefix === "/" ? true : pathname.startsWith(c.prefix))).sort(
    (a, b) => b.prefix.length - a.prefix.length,
  )[0];
}
