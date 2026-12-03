import Link from "next/link";
import { notFound } from "next/navigation";
import { FunnelHero } from "@/components/sections/ServicePage";
import { ViewContent } from "@/components/analytics/ViewContent";
import { Answer, CheckList, CtaBand, FaqList, Heading, Section } from "@/components/sections/Blocks";
import { JsonLd } from "@/components/sections/JsonLd";
import { AREAS } from "@/content/areas";
import { COUNTIES, getCounty, type County } from "@/content/counties";
import { serviceSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";

const IMAGE: Record<County["coast"], [string, string]> = {
  Gulf: ["/images/blog/gulf-coast-beach-homes-aerial.jpg", "Aerial view of waterfront homes along the coast"],
  Atlantic: ["/images/blog/florida-waterfront-condo-community-aerial.jpg", "Aerial view of a waterfront condominium community"],
  "Gulf and Atlantic": ["/images/areas/clearwater-beach-gulf-shoreline.jpg", "Beach shoreline with clear water"],
  Inland: ["/images/areas/brandon-palm-lined-neighborhood-street.jpg", "Palm-lined neighborhood street"],
};

const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

function checks(c: County) {
  const out: string[] = [];
  if (c.coast !== "Inland") out.push("Check the FEMA flood zone, elevation and storm surge history before you make an offer", "Get a wind mitigation inspection to lower insurance costs");
  else out.push("Check flood zones near lakes, rivers and retention ponds", "Ask whether rural homes use a private well and septic system");
  if (c.region === "Central Florida" || c.region === "North Florida" || c.region === "Tampa Bay") out.push("Ask about sinkhole history and whether the policy includes sinkhole coverage");
  out.push(`Review HOA, condominium and any CDD fees and rules for communities in ${c.name}`, "Confirm roof age and get insurance quotes early");
  return out;
}

export function generateStaticParams() {
  return COUNTIES.map((c) => ({ county: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/areas/counties/[county]">) {
  const { county } = await params;
  const c = getCounty(county);
  if (!c) return {};
  return pageMeta({
    title: `${c.name}, FL Real Estate & Property Management | Prime 1`.length > 65 ? `${c.name} Real Estate & Property Management | Prime 1` : `${c.name}, FL Real Estate & Property Management | Prime 1`,
    description: `Real estate and HOA management in ${c.name}, Florida: ${list(c.cities.slice(0, 4))}${c.cities.length > 4 ? " and more" : ""}. Buy, sell, rent or request a management proposal.`.slice(0, 160),
    path: `/areas/counties/${c.slug}`,
    image: "/og/areas.jpg",
  });
}

export default async function CountyPage({ params }: PageProps<"/areas/counties/[county]">) {
  const { county } = await params;
  const c = getCounty(county);
  if (!c) notFound();
  const guides = AREAS.filter((a) => a.county === c.name);
  const guideFor = (city: string) => guides.find((g) => g.name === city);
  const nearby = COUNTIES.filter((x) => x.region === c.region && x.slug !== c.slug);
  const [image, imageAlt] = IMAGE[c.coast];
  const coastText = c.coast === "Inland" ? "an inland county" : c.coast === "Gulf and Atlantic" ? "a county with both Gulf and Atlantic waters" : `a county on Florida's ${c.coast} coast`;
  const path = `/areas/counties/${c.slug}`;
  const faqs = [
    { q: `Does Prime 1 work in ${c.name}?`, a: `Yes. Prime 1 Realty serves buyers, sellers, landlords and tenants throughout Florida, including ${list(c.cities.slice(0, 5))} in ${c.name}. Tell us where the property is and a licensed professional follows up.` },
    { q: `Can Prime 1 manage an HOA or condominium association in ${c.name}?`, a: `Prime 1 Property Management, a licensed Florida community association management firm, reviews management requests from HOAs, condominium associations and commercial property owners in ${c.name}. Site coverage for your property is part of the proposal.` },
    { q: `What is the county seat of ${c.name}?`, a: `${c.seat} is the county seat of ${c.name}, where the county's courthouse and most county offices are located.` },
  ];
  return (
    <>
      <ViewContent category="area" name={c.name} />
      <JsonLd data={serviceSchema({ name: `Real estate services in ${c.name}, FL`, description: c.note, path, serviceType: "Real estate brokerage and property management", areas: [c.name, ...c.cities] })} />
      <FunnelHero
        crumbs={[{ label: "Areas", href: "/areas" }, { label: "Counties", href: "/areas/counties" }, { label: c.name, href: path }]}
        eyebrow={`${c.region} · County seat: ${c.seat}`}
        h1={`${c.name} real estate & property management`}
        lede={c.note}
        image={image}
        imageAlt={imageAlt}
        bullets={["Buy, sell or rent", "HOA, condo & commercial management", `Serving every community in ${c.name}`]}
      />
      <Section tone="white">
        <div className="mx-auto max-w-3xl">
          <Answer question={`What should I know about real estate in ${c.name}?`}>
            {c.name} is {coastText} in {c.region}, with {c.seat} as its county seat. {c.note} Prime 1 Realty and Prime 1 Property Management serve clients in {list(c.cities)}.
          </Answer>
        </div>
      </Section>
      <Section tone="paper">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <Heading eyebrow="Cities & communities" title={`Communities in ${c.name}`} />
            <ul className="mt-8 flex flex-wrap gap-2">
              {c.cities.map((city) => {
                const g = guideFor(city);
                return (
                  <li key={city}>
                    {g ? (
                      <Link href={`/areas/${g.slug}`} className="inline-block rounded-full bg-ink px-4 py-2 font-semibold text-white hover:bg-ink/85">{city} guide</Link>
                    ) : (
                      <span className="inline-block rounded-full border border-line bg-white px-4 py-2 font-semibold">{city}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <Heading eyebrow="Before you buy" title={`What to check in ${c.name}`} />
            <CheckList className="mt-8" items={checks(c)} />
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/residential#start" className="btn btn-red">Find homes in {c.name}</Link>
              <Link href="/home-valuation" className="btn btn-ghost">Value my home</Link>
            </div>
          </div>
        </div>
      </Section>
      <Section tone="white">
        <div className="mx-auto max-w-3xl">
          <Heading eyebrow="Commercial & associations" title={`Commercial property and association management in ${c.name}`} />
          <p className="mt-6 text-lg text-muted">
            Prime 1 Realty represents buyers, sellers, landlords and tenants of office, retail, industrial and investment property in {c.name}. Prime 1 Property Management reviews management requests from homeowners associations, condominium associations and commercial property owners in the county.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/commercial" className="btn btn-ghost">Commercial real estate</Link>
            <Link href="/property_management" className="btn btn-ghost">Request a management proposal</Link>
          </div>
        </div>
      </Section>
      <Section tone="paper">
        <FaqList faqs={faqs} title={`${c.name} real estate questions`} />
      </Section>
      <Section tone="white" className="!py-12">
        <h2 className="text-2xl">Other {c.region} counties</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {nearby.map((o) => (
            <Link key={o.slug} href={`/areas/counties/${o.slug}`} className="rounded-full border border-line px-3 py-1.5 text-sm font-semibold hover:border-ink">{o.name}</Link>
          ))}
          <Link href="/areas/counties" className="rounded-full border border-ink px-3 py-1.5 text-sm font-semibold">All 67 counties</Link>
        </div>
      </Section>
      <CtaBand title={`Buying, selling or managing in ${c.name}?`} body="Tell us what you need and a licensed professional will follow up." primary={{ label: "Get started", href: "#start" }} location={`county_${c.slug}_cta`} />
    </>
  );
}
