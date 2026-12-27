/** Agent offer copy for /join and its AI version. Numbers come from src/config/offer.ts. The executed ICA governs. */
import { OFFER, SPLIT_LABEL, STANDARDS, usd } from "@/config/offer";


export const STATS = [
  { v: SPLIT_LABEL.residential, l: "Residential split", s: `Until the ${usd(OFFER.residential.cap)} anniversary-year cap, then 100%` },
  { v: SPLIT_LABEL.commercial, l: "Commercial split", s: `Through ${usd(OFFER.commercial.threshold)} qualifying GCI, then ${SPLIT_LABEL.commercialAbove}` },
  { v: `${usd(OFFER.fees.onboarding)} + ${usd(OFFER.fees.techMonthly)}/mo`, l: "Onboarding + technology", s: "No desk fee. No franchise fee." },
  { v: "Tampa Bay & South Florida", l: "Initial recruiting markets", s: "Suncoast Tampa Association of REALTORS® (STAR) and MIAMI REALTORS® + RWorld markets, including Palm Beach and the Treasure Coast." },
];

export const JOIN_STATS = STATS;

export const FAQS = [
  {
    q: "Who is Prime 1 looking for?",
    a: `Experienced, independently producing licensed Florida real estate agents who prioritize listings and want independent contractor affiliation: residential agents with ${STANDARDS.residentialLabel}, and commercial agents with ${STANDARDS.commercialLabel}. Each applicant is assessed individually; there is no fixed transaction count. Our initial recruiting campaigns focus on Tampa Bay and the MIAMI REALTORS® + RWorld markets of Miami-Dade, Broward, Palm Beach, Martin and St. Lucie; qualified Florida agents may apply statewide.`,
  },
  {
    q: "What is the residential split and cap?",
    a: `Qualifying residential business you generate is ${SPLIT_LABEL.residential} until you pay ${usd(OFFER.residential.cap)} to Prime 1 in your anniversary year. You then keep 100% of qualifying commissions for the rest of that anniversary year. At ${SPLIT_LABEL.residential}, about ${usd(OFFER.residential.cap / (1 - OFFER.residential.agentShare))} of qualifying GCI reaches the cap.`,
  },
  {
    q: "What is the commercial split?",
    a: `Qualifying commercial business you generate is ${SPLIT_LABEL.commercial} through ${usd(OFFER.commercial.threshold)} in qualifying gross commission income, then ${SPLIT_LABEL.commercialAbove}.`,
  },
  {
    q: "What about company-generated business?",
    a: `Company-generated business is ${SPLIT_LABEL.company}. It is outside the residential cap and stays Prime 1 business.`,
  },
  {
    q: "What fees are there, and which continue after the cap?",
    a: `${usd(OFFER.fees.onboarding)} one-time onboarding, ${usd(OFFER.fees.techMonthly)} per month for technology, and mandatory transaction coordination of ${usd(OFFER.fees.transactionCoordination)} per covered file, per side, at settlement. There are no desk or franchise fees. The technology fee and transaction coordination continue after you reach the cap; only the split stops.`,
  },
  {
    q: "How do I become eligible for company leads and listing appointments?",
    a: `After affiliation, the ${OFFER.activationDays}-day Producer Activation Program establishes administrative and operational readiness. Earlier approval is at the Broker of Record's discretion. Completion makes you eligible for consideration only. Advisors who demonstrate consistent production, professionalism and responsiveness may be considered for brokerage generated listing opportunities. Assignments are discretionary, subject to availability and approval by the Broker of Record. No minimum number of leads or listing appointments is guaranteed.`,
  },
  {
    q: "Do I have to work from an office?",
    a: "No. Our initial recruiting campaigns focus on Tampa Bay and the MIAMI REALTORS® + RWorld markets of Miami-Dade, Broward, Palm Beach, Martin and St. Lucie. Qualified Florida agents may apply from anywhere in the state. Using the corporate office is optional. If you choose to use it, schedule your first visit for orientation and building access. After that you can use the office without scheduling each visit.",
  },
  {
    q: "What happens to my MLS, association, listings and pending deals?",
    a: "Prime 1 keeps its existing REALTOR® association and MLS setup. Before you transfer, we confirm what you need to keep or transfer your membership and get the MLS access you need through Prime 1. After approval you get written transition instructions for MLS access, active listings, pending transactions and technology. Any additional brokerage participation, agreement or fee is approved by the broker before you transfer.",
  },
  {
    q: "How does affiliation work?",
    a: "Review the offer, FAQ and steps on this page, then apply. The current approved agreement and handbook will be provided before any signature, fee or transfer. Every application stays pending until the broker decides. After approval you e-sign the agreement, pay the onboarding fee, and transfer your license. Once your license shows Prime 1, your Virtual Office opens and our administrative team completes your onboarding. Affiliation is not an employment application, and approval and license transfer decisions rest exclusively with the Broker of Record.",
  },
  {
    q: "Can I talk with the broker before deciding?",
    a: "You can include a written request to speak or meet with your application and say what you want to discuss. It is attached to your file. The broker may reply in writing, offer a call or meeting, or decide from your file. There are no preliminary interviews or automatic appointments.",
  },
  {
    q: "Will I be charged before I am approved?",
    a: "No. The agreement, anything the broker has signed, the onboarding payment and license transfer instructions are released only after broker approval.",
  },
];
