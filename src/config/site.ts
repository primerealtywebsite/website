/**
 * Single source of truth for business facts, links and integrations.
 * Every page, schema block, sitemap entry and tracking call reads from here.
 */

/** Keeps only digits, so a pasted ID with spaces or quotes can never break the inline tag script. */
function digits(v: string | undefined) {
  return (v ?? "").replace(/\D/g, "");
}

export const site = {
  name: "Prime 1 Realty",
  legalName: "Antony Kenneth Stefan Oseitutu PLLC",
  pmName: "Prime 1 Property Management",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://www.prime1realty.net",
  tagline: "Florida residential & commercial real estate brokerage and community association management throughout Florida",
  description:
    "Prime 1 Realty is a licensed Florida real estate brokerage and Prime 1 Property Management is a licensed Florida community association management firm. Both serve clients throughout Florida.",
  phone: {
    display: "(813) 295-8215",
    href: "tel:+18132958215",
    /** Calls only: this number cannot receive text messages, so the site never offers sms: links. */
    e164: "+18132958215",
    /** Office line. Live 24/7 answering applies ONLY to community association emergencies (Prime 1 Property Management). */
    answered: "Mon–Fri, 9 AM–5 PM ET",
    emergency: "24/7 live answering for community association emergencies",
    callsOnly: "Calls only, no text messages",
    /** One standard response commitment for online inquiries, used on every page, form and confirmation (Antony, 2 Dec 2026: published commitments must be consistent). */
    response: "usually within one business day",
  },
  email: "admin@prime1realty.net",
  address: {
    street: "1600 E 8th Ave, Suite A200",
    city: "Tampa",
    region: "FL",
    postal: "33605",
    country: "US",
    neighborhood: "Centro Ybor",
    lat: 27.9607,
    lng: -82.4423,
  },
  mapsUrl:
    "https://www.google.com/maps/dir/?api=1&destination=1600+E+8th+Ave+A200+Tampa+FL+33605",
  hours: { label: "Mon–Fri, 9:00 AM–5:00 PM ET", days: "Mo-Fr", opens: "09:00", closes: "17:00", note: "Closed on all federal holidays" },
  /** Statewide: both companies serve clients throughout Florida in every region. */
  serviceArea: ["Florida"],
  region: "throughout Florida",
  socials: {
    facebook: "https://www.facebook.com/prime1realtyfl/",
    instagram: "https://www.instagram.com/prime1_realty/",
    linkedin: "https://www.linkedin.com/company/prime1-realty",
    youtube: "https://www.youtube.com/@Prime1RealtyNet",
    x: "https://x.com/Prime1RealtyNet",
    zillow: "https://www.zillow.com/profile/Prime1Realty",
  },
  portals: {
    /**
     * Rental OWNER portal. Buildium signs rental owners in through its shared authentication page (the
     * Resident Center itself says "Property manager, rental owner, or vendor? Sign in here" and links here),
     * so this generic-looking Buildium sign-in is the correct owner destination. Verified 26 Nov 2026.
     */
    owner: "https://prime1pm.managebuilding.com/manager/public/authentication/login",
    /** Buildium Resident Center: tenants AND association homeowners / board members sign in here. */
    resident: "https://prime1pm.managebuilding.com/Resident/portal/login",
    association: "https://prime1pm.managebuilding.com/Resident/portal/login",
    rentalApplication: "https://prime1pm.managebuilding.com/Resident/rental-application/new",
    /** Agent Login: the Virtual Office for affiliated agents (it links on to the Agent Portal and tools). */
    agent: "/virtual-office",
    /** Legacy agent portal (app.prime1realty.net), linked from inside the Virtual Office. */
    agentPortal: "https://app.prime1realty.net/",
    /** The one Join Prime 1 path for every channel (homepage, Careers, join. subdomain, LinkedIn, campaigns). */
    joinHome: "/join",
    join: "/join",
    petScreening: "https://prime1realty.petscreening.com/",
  },
  /**
   * Home search (IDX) stays on the current platform. Before the domain moves to this
   * site, set NEXT_PUBLIC_IDX_BASE_URL to the IDX subdomain (e.g. https://search.prime1realty.net).
   */
  idxBase: process.env.NEXT_PUBLIC_IDX_BASE_URL || "https://www.prime1realty.net",
  /**
   * Consultation booking calendar (Calendly / Cal.com). Until it is set, "Book" buttons become
   * "Request a call back" and do NOT fire Meta Schedule, so Schedule only counts real bookings.
   */
  bookingUrl: process.env.NEXT_PUBLIC_BOOKING_URL || "/lets-connect#start",
  bookingConfigured: Boolean(process.env.NEXT_PUBLIC_BOOKING_URL),
  /**
   * Agent recruiting. Complete application records go to Antony (`notify`) for a decision, with the admin
   * inbox copied (`cc`) for records. There is no booking calendar and no invitation to email the broker
   * about joining: applicants may submit a written request to speak, attached to their application.
   */
  recruiting: {
    name: "Antony Oseitutu",
    email: "antony@prime1realty.net",
    notify: process.env.RECRUITING_EMAIL_TO || "antony@prime1realty.net",
    cc: "admin@prime1realty.net",
  },
  /**
   * Google Ads tag (AW-17574854752). Conversion labels come from Google Ads > Goals > Conversions >
   * (action) > Tag setup > "send_to: AW-17574854752/<LABEL>". Until a label is set, the matching
   * event still goes to Google as a plain event (usable for event-based conversions in Google Ads).
   */
  /** Google Analytics 4 property (same one the previous site used, so reporting continues). */
  ga4Id: process.env.NEXT_PUBLIC_GA4_ID || "G-NDND810E86",
  /**
   * Microsoft Advertising UET tag ID (Microsoft Ads > Tools > UET tag). When set, every conversion
   * event (leads, calls, bookings, agent applications) is mirrored to Microsoft Ads as well.
   */
  msUetId: process.env.NEXT_PUBLIC_MS_UET_ID || "",
  /** Microsoft Clarity (session recordings + heatmaps). Project: clarity.microsoft.com */
  clarityId: process.env.NEXT_PUBLIC_CLARITY_ID || "zhvywhzeab",
  googleAds: {
    id: process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || "AW-17574854752",
    labels: {
      /** "Website lead form (prime1realty.net)", created 26 Nov 2026 (Submit lead form, primary). */
      lead: process.env.NEXT_PUBLIC_GADS_LABEL_LEAD || "FbqpCNCeiMAdEOCArLxB",
      /** "Click to call (prime1realty.net)": tap on a tel: link, secondary (observation) action, created 4 Dec 2026. */
      call: process.env.NEXT_PUBLIC_GADS_LABEL_CALL || "kR07CM6q7cQdEOCArLxB",
      schedule: process.env.NEXT_PUBLIC_GADS_LABEL_SCHEDULE || "",
      agent: process.env.NEXT_PUBLIC_GADS_LABEL_AGENT || "",
      /** Property management only (HOA/condo/rental/commercial PM). When set, PM leads and calls use these instead of lead/call. */
      leadManagement: process.env.NEXT_PUBLIC_GADS_LABEL_LEAD_MANAGEMENT || "",
      callManagement: process.env.NEXT_PUBLIC_GADS_LABEL_CALL_MANAGEMENT || "",
      /** "Calls from website" conversion: swaps the displayed number for a Google forwarding number on ad visits */
      /** "Calls from website (prime1realty.net)": Google forwarding number, calls of 60s+, created 26 Nov 2026. */
      phone: process.env.NEXT_PUBLIC_GADS_LABEL_PHONE || "17RbCNOeiMAdEOCArLxB",
    },
  },
  /**
   * LinkedIn Insight Tag, Partner ID 10232810 (Antony's Ad Account 506742680), created 4 Dec 2026.
   * Conversion IDs come from Campaign Manager > Analyze > Conversion tracking > (conversion) > "JavaScript / event-specific":
   * create the conversion with the method "Event-specific" and copy its numeric ID.
   */
  linkedin: {
    partnerId: digits(process.env.NEXT_PUBLIC_LINKEDIN_PARTNER_ID || "10232810"),
    conversions: {
      /** "Agent application (prime1realty.net/join)", Submit application, event-specific, created 4 Dec 2026. */
      application: digits(process.env.NEXT_PUBLIC_LINKEDIN_CONV_APPLICATION || "32769450"),
      /** Optional: any other website lead form (management, sell, buy...). */
      lead: digits(process.env.NEXT_PUBLIC_LINKEDIN_CONV_LEAD),
    },
  },
  metaPixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID || "1366010352139492",
  mls: "Stellar MLS",
} as const;

export const idx = {
  search: `${site.idxBase}/home-search`,
  rentals: `${site.idxBase}/home-search`,
  commercial: `${site.idxBase}/home-search`,
};

export const people = {
  antony: {
    slug: "antony-oseitutu",
    name: "Antony Oseitutu",
    role: "Owner, Broker of Record & Designated CAM",
    realtorMember: true,
    /** Short label for page titles. */
    short: "Broker & Designated CAM",
    titles: ["Owner | Broker of Record, Prime 1 Realty", "Designated CAM, Prime 1 Property Management", "REALTOR®"],
    email: "antony@prime1realty.net",
    /** Antony's approved photo (2 Dec 2026). The goatee photo (antony-oseitutu-2026.jpg) must never be used. */
    image: "/images/team/antony-oseitutu-dec26.jpg" as string | null,
    cutout: null as string | null,
    /** Antony, 2 Dec 2026: his biography must remain EXACTLY as written. Do not add, remove, rewrite or modify any of it (no education). */
    bio: [
      "Antony Oseitutu leads Prime 1 Realty as Broker of Record and serves as Designated Community Association Manager for Prime 1 Property Management. His work spans residential and commercial brokerage, rental property management and community association management.",
      "Born in Bern, Switzerland, Antony is a Swiss citizen and a naturalized United States citizen. He built Prime 1 so owners, buyers, sellers and boards throughout Florida could work with one accountable firm instead of juggling separate agents and managers.",
      "Outside real estate, Antony is a licensed race car driver in the United States and overseas.",
    ],
  },
  jennifer: {
    slug: "jennifer-rivera",
    name: "Jennifer M. Rivera",
    role: "Licensed Community Association Manager",
    short: "Licensed CAM",
    titles: ["Licensed Community Association Manager, Prime 1 Property Management"],
    email: "jennifer@prime1realty.net",
    /** Antony's 26 Nov 2026 review: use a clear photo consistent with the other profiles (file pending from the office). */
    image: "/images/team/jennifer-rivera-dec26.jpg" as string | null,
    cutout: null as string | null,
    /** Short bio supplied by Antony Oseitutu, 3 Dec 2026 (replaces the 26 Nov version). Do not edit without his approval. */
    bio: [
      "Jennifer M. Rivera brings experience in commercial property operations, property accounting and association management to Prime 1 Property Management.",
      "She previously supported a portfolio of more than 30 commercial properties, with experience in tenant relations, operating budgets and common area maintenance reconciliations.",
    ],
  },
  gabrielle: {
    slug: "gabrielle-ortiz",
    name: "Gabrielle Ortiz",
    role: "Operations & Transaction Support",
    short: "Operations & Transaction Support",
    /** Antony, 2 Dec 2026: her profile must remain unchanged, and the website must never mention Northern Lights Operations (internal arrangement). */
    titles: ["Operations & Transaction Support, Prime 1 Realty and Prime 1 Property Management"],
    email: "admin2@prime1realty.net",
    image: "/images/team/gabrielle-ortiz-dec26.jpg" as string | null,
    cutout: null as string | null,
    /** Approved by Antony Oseitutu, 26 Nov 2026. Do not edit without his approval. */
    bio: [
      "Gabrielle provides dedicated operational and administrative support to Prime 1 Realty and Prime 1 Property Management, supporting residential brokerage, commercial real estate and community association management operations.",
      "Within Prime 1 Realty, her responsibilities include agent affiliation administration, onboarding, CRM records management, listing administration, brokerage systems support, transaction documentation, deadline tracking and administrative compliance support.",
      "Gabrielle provides transaction support to affiliated residential and commercial real estate professionals throughout the transaction process, from contract execution through closing, facilitating communication with transaction participants and maintaining organized records.",
      "Within Prime 1 Property Management, Gabrielle provides administrative support through association records management, routine Buildium administration, prospective association database maintenance, board meeting logistics, vendor documentation, insurance certificate tracking, maintenance records and association onboarding documentation.",
      "Working under the direction of Prime 1 leadership, Gabrielle contributes to the efficient operation of both business divisions, supporting affiliated real estate professionals and licensed community association management personnel.",
    ],
  },
  delilah: {
    slug: "delilah-goodman",
    name: "Delilah Goodman",
    role: "Real Estate Advisor",
    short: "Real Estate Advisor",
    realtorMember: true,
    titles: ["Real Estate Advisor"],
    email: "delilah@prime1realty.net",
    city: "Fort Lauderdale",
    phone: { display: "(786) 431-8139", e164: "+17864318139" },
    image: "/images/team/delilah-goodman.webp",
    cutout: null,
    bio: [
      "Based in Fort Lauderdale, Delilah represents sellers of residential and commercial properties across South Florida and the Treasure Coast. She is a member of MIAMI REALTORS® and RWorld.",
    ],
  },
} as const;

export type PersonKey = keyof typeof people;

export const realEstateAdvisors = [people.delilah];
