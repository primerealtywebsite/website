/** Homepage content shared by the page and its AI version. */

export const HOME = {
  h1: "Florida real estate and property management",
  lede: "Prime 1 Realty is a Florida real estate brokerage and Prime 1 Property Management is a Florida community association management firm. Tell us what you need and the right division will respond with a clear next step.",
  bullets: ["Residential brokerage: buy, sell and lease", "Commercial: acquisitions, dispositions and leasing", "Association & commercial property management"],
  whoQ: "Who is Prime 1 Realty?",
  whoA: "Prime 1 Realty is a licensed Florida real estate brokerage serving residential and commercial clients. Prime 1 Property Management is a licensed Florida community association management firm serving association boards and commercial property owners. Both operate from corporate headquarters in Tampa and serve clients throughout Florida.",
};

export const PATHS = [
  { icon: "Buy" as const, title: "Residential real estate", body: "Buyer and seller representation, pricing analysis and transaction oversight for Florida homes and condominiums.", href: "/residential", cta: "Residential services", image: "/images/buy/florida-pool-home-at-dusk.jpg", alt: "Modern Florida home with a swimming pool" },
  { icon: "Building" as const, title: "Commercial real estate", body: "Acquisitions, dispositions, investment sales, commercial leasing, tenant representation and owner's representation.", href: "/commercial", cta: "Commercial services", image: "/images/areas/tampa-downtown-skyline.jpg", alt: "Downtown office towers" },
  { icon: "Community" as const, title: "Property & association management", body: "Homeowners, condominium and commercial property owners' associations, and commercial property management.", href: "/property_management", cta: "Management services", image: "/images/blog/florida-condo-association-marina.jpg", alt: "Condominium towers with palm trees" },
  { icon: "Sell" as const, title: "Sell a home", body: "A broker-prepared property analysis with comparable sales and a pricing range.", href: "/sell-your-home", cta: "Request a property analysis", image: "/images/sell/tampa-bay-brick-home-for-sale.jpg", alt: "Two-story Florida home with palm trees" },
  { icon: "Key" as const, title: "Lease a home", body: "Residential leasing, plus applications for rental homes managed by Prime 1.", href: "/rent", cta: "Rental services", image: "/images/rent/new-tenant-receiving-keys.jpg", alt: "Renter receiving keys to a new home" },
  { icon: "Badge" as const, title: "Real estate professionals", body: "Independent contractor affiliation for experienced, producing residential and commercial agents throughout Florida.", href: "/join", cta: "Affiliate with Prime 1", image: "/images/commercial/glass-office-interior.jpg", alt: "Modern brokerage office" },
];

/** Homepage FAQs: only questions the sections above do not already answer (Antony, 2 Dec 2026: no repeated corporate facts). */
export const FAQS = [
  { q: "How do I reach the right division?", a: "Use the form on this page or call (813) 295-8215. Your request is routed to residential brokerage, commercial real estate or management, and the responsible team follows up." },
  { q: "Is there a cost for a property analysis or management proposal?", a: "No. Seller property analyses, home valuations and management proposals are provided without cost or obligation." },
  { q: "What is the difference between Prime 1 Realty and Prime 1 Property Management?", a: "Prime 1 Realty is the real estate brokerage: residential and commercial sales, purchases and leasing. Prime 1 Property Management is the community association management firm: homeowners, condominium and commercial property owners' associations, plus commercial property management." },
];
