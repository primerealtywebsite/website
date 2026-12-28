import { RESIDENTIAL_LISTING_COVERAGE, LISTING_REQUIREMENT, MANAGEMENT_REQUIREMENT } from "@/content/lead-qualification";

/** Homepage content shared by the page and its AI version. */

export const HOME = {
  h1: "Florida real estate and property management",
  lede: "Prime 1 Realty represents residential sellers in Tampa Bay and South Florida and commercial sellers in South Florida. Prime 1 Property Management provides tailored management proposals for association boards and commercial property owners.",
  bullets: ["Luxury residential listings", "Commercial seller representation", "Association & commercial property management"],
  whoQ: "Who is Prime 1 Realty?",
  whoA: "Prime 1 Realty is a licensed Florida real estate brokerage serving residential and commercial clients. Prime 1 Property Management is a licensed Florida community association management firm serving association boards and commercial property owners. Both serve clients throughout Florida.",
};

export const HOME_RECRUITING = {
  title: "For advisors who already win listings",
  paragraphs: [
    "Prime 1 Realty is selectively inviting experienced residential listing advisors in Tampa Bay and South Florida. We’re looking for Florida agents who generate their own seller business, can show recent listing production, and lead a listing from the first appointment through closing.",
    "We’re also opening one commercial seat for a seasoned producer with an established practice and a verifiable record of closing investment sales and leasing assignments.",
    "Review the affiliation terms and apply directly. If you’d like to speak with Antony Oseitutu, request a private conversation in your application. Google Meet is available, and a Tampa office meeting can be arranged.",
  ],
  cta: "Review affiliation terms and apply",
  href: "/join",
};

export const PATHS = [
  { icon: "Buy" as const, title: "Residential real estate", body: "Seller representation, pricing analysis and marketing for Tampa Bay and South Florida homes and condominiums.", href: "/sell-your-home", cta: "Sell a home", image: "/images/buy/florida-pool-home-at-dusk.jpg", alt: "Modern Florida home with a swimming pool" },
  { icon: "Building" as const, title: "Commercial real estate", body: "Pricing, marketing and negotiations for South Florida commercial and investment properties.", href: "/sales_acquisitions", cta: "Sell commercial property", image: "/images/commercial/white-commercial-building.jpg", alt: "Modern commercial building" },
  { icon: "Community" as const, title: "Property & association management", body: "Homeowners, condominium and commercial property owners' associations, and commercial property management.", href: "/property_management", cta: "Management services", image: "/images/blog/florida-condo-association-marina.jpg", alt: "Condominium towers with palm trees" },
  { icon: "Key" as const, title: "Lease a home", body: "Residential leasing, plus applications for rental homes managed by Prime 1.", href: "/rent", cta: "Rental services", image: "/images/rent/new-tenant-receiving-keys.jpg", alt: "Renter receiving keys to a new home" },
  { icon: "Badge" as const, title: "Real estate professionals", body: "Independent contractor affiliation for experienced, producing residential and commercial agents throughout Florida.", href: "/join", cta: "Affiliate with Prime 1", image: "/images/commercial/glass-office-interior.jpg", alt: "Modern brokerage office" },
];

/** Homepage FAQs: only questions the sections above do not already answer (Antony, 2 Dec 2026: no repeated corporate facts). */
export const FAQS = [
  { q: "Where does Prime 1 represent sellers?", a: RESIDENTIAL_LISTING_COVERAGE },
  { q: "How does Prime 1 evaluate listing opportunities?", a: LISTING_REQUIREMENT },
  { q: "How are management fees determined?", a: MANAGEMENT_REQUIREMENT },
  { q: "How do I reach the right division?", a: "Use the form on this page or call (813) 295-8215. Your request is routed to residential brokerage, commercial real estate or management, and the responsible team follows up." },
  { q: "Is there a cost for a property analysis or management proposal?", a: "No. Seller property analyses, home valuations and management proposals are provided without cost or obligation." },
  { q: "What is the difference between Prime 1 Realty and Prime 1 Property Management?", a: "Prime 1 Realty is the real estate brokerage: residential and commercial seller representation. Prime 1 Property Management is the community association management firm: homeowners, condominium and commercial property owners' associations, plus commercial property management." },
];
