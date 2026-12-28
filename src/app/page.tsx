import Image from "next/image";
import Link from "next/link";
import { TAMPA_COMMERCIAL_CAM_PATH } from "@/content/lead-qualification";
import { FunnelHero } from "@/components/sections/ServicePage";
import { BrokerCard, CheckList, CtaBand, FaqList, Heading, Photo, Section, Steps } from "@/components/sections/Blocks";
import { Reveal } from "@/components/sections/Reveal";
import { IconArrow, IconBadge, IconBuilding, IconBuy, IconCheck, IconClock, IconCommunity, IconKey, IconPin, IconSell } from "@/components/icons";
import { AREAS, FEATURED_AREAS } from "@/content/areas";
import { POSTS } from "@/content/blog";
import { pageMeta } from "@/lib/seo";
import { HOME_LANGUAGES } from "@/content/i18n";
import { FAQS, HOME, HOME_RECRUITING, PATHS } from "@/content/home";

export const metadata = pageMeta({
  title: "Prime 1 | Florida Real Estate & Property Management",
  description:
    "Florida residential and commercial real estate brokerage, plus HOA, condominium, commercial association and commercial property management statewide.",
  path: "/",
  languages: HOME_LANGUAGES,
});

const PATH_ICONS = { Sell: IconSell, Buy: IconBuy, Key: IconKey, Community: IconCommunity, Building: IconBuilding, Badge: IconBadge };

export default function Home() {
  const posts = [...POSTS].sort((a, b) => b.published.localeCompare(a.published)).slice(0, 3);
  return (
    <>
      <FunnelHero
        eyebrow="Prime 1 Realty · Prime 1 Property Management"
        h1={HOME.h1}
        lede={HOME.lede}
        image="/images/blog/modern-florida-luxury-home-pool.jpg"
        imageAlt="Modern Florida home with a pool and palm trees"
        bullets={HOME.bullets}
        secondary={{ label: "Tampa Bay commercial association proposal", href: `${TAMPA_COMMERCIAL_CAM_PATH}#start` }}
        funnelTitle="How can we help?"
      />

      {/* Trust strip */}
      <div className="border-b border-line bg-white">
        <div className="container-x grid grid-cols-2 gap-4 py-6 text-sm md:grid-cols-4">
          {[
            [IconCheck, "Licensed FL brokerage", "Residential & commercial"],
            [IconCommunity, "Licensed CAM firm", "Associations throughout Florida"],
            [IconPin, "Statewide service", "Clients in every Florida region"],
            [IconClock, "Office Mon–Fri, 9–5 ET", "24/7 live answering for association emergencies"],
          ].map(([Icon, t, s]) => {
            const I = Icon as typeof IconCheck;
            return (
              <div key={t as string} className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-red-soft text-red">
                  <I size={20} />
                </span>
                <span>
                  <span className="block font-bold">{t as string}</span>
                  <span className="block text-muted">{s as string}</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Choose your path */}
      <Section>
        <Heading eyebrow="Our divisions" title="What we do" intro="Three principal business areas, each with its own team and services." />
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-4 lg:grid-cols-6">
          {PATHS.map((p, i) => {
            const PathIcon = PATH_ICONS[p.icon];
            return (
            <Reveal key={p.href} className={`min-w-0 sm:col-span-2 ${i === PATHS.length - 1 ? "sm:col-start-2 lg:col-start-auto" : ""} ${i >= PATHS.length - 2 ? "lg:col-span-3" : "lg:col-span-2"}`}>
              <Link href={p.href} className="card group flex h-full flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]">
                <div className={`relative aspect-[16/10] overflow-hidden bg-sand ${i >= PATHS.length - 2 ? "lg:aspect-[5/2]" : ""}`}>
                  <Image src={p.image} alt={p.alt} fill sizes={i >= PATHS.length - 2 ? "(min-width:640px) 50vw, 100vw" : "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"} className="object-cover transition duration-500 group-hover:scale-[1.04]" />
                  <span className="absolute left-4 top-4 grid size-11 place-items-center rounded-lg bg-white text-red shadow">
                    <PathIcon size={22} />
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-2xl">{p.title}</h3>
                  <p className="mt-2 flex-1 leading-relaxed text-muted">{p.body}</p>
                  <span className="mt-5 inline-flex items-center gap-2 font-bold text-red">
                    {p.cta} <IconArrow size={18} className="transition group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </Reveal>
            );
          })}
        </div>
      </Section>

      {/* Commercial spotlight */}
      <Section tone="paper">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <Photo src="/images/commercial/office-building-lobby-evening.jpg" alt="Commercial office building in Florida" ratio="5/4" />
          </Reveal>
          <div>
            <Heading eyebrow="Commercial real estate" title="Investment and advisory representation" intro="For investors, developers, property owners and business owners: acquisitions, dispositions, investment sales, commercial leasing, tenant representation and owner's representation." />
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/commercial#start" className="btn btn-red">
                Discuss a commercial assignment <IconArrow size={18} />
              </Link>
              <Link href="/commercial_properties" className="btn btn-ghost">Commercial listings</Link>
            </div>
          </div>
        </div>
      </Section>

      {/* Management spotlight */}
      <Section tone="ink">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <Heading tone="dark" eyebrow="Prime 1 Property Management" title="Association and commercial property management" intro="For homeowners associations, condominium associations, commercial property owners' associations and commercial property owners throughout Florida." />
            <CheckList tone="dark" className="mt-6 text-white/90" items={["Financial reporting and budget preparation", "Inspections, covenant enforcement and architectural review", "Meeting notices, association records and vendor oversight", "24/7 live telephone answering for community association emergencies"]} />
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/property_management#start" className="btn btn-red">
                Request an Association Management Proposal <IconArrow size={18} />
              </Link>
              <Link href="/commercial_property_management" className="btn btn-ghost text-white">Commercial property management</Link>
            </div>
          </div>
          <Reveal>
            <Photo src="/images/blog/florida-waterfront-condo-community-aerial.jpg" alt="Aerial view of a waterfront condominium community managed in Florida" ratio="4/3" />
          </Reveal>
        </div>
      </Section>

      <Section tone="paper">
        <Heading eyebrow="How it works" title="From inquiry to a clear next step" />
        <Steps
          steps={[
            { title: "Tell us what you need", body: "Answer a few questions or call the office. There is no obligation." },
            { title: "Reviewed by the right division", body: "Residential, commercial or management: your request goes to the team responsible for it." },
            { title: "Receive a written next step", body: "A property analysis, matching properties, a proposal or a consultation." },
          ]}
        />
      </Section>

      <Section tone="white">
        <BrokerCard />
      </Section>

      {/* Areas */}
      <Section tone="sand">
        <Heading eyebrow="Florida market guides" title={`Guides for ${AREAS.length} Florida cities`} intro="Neighborhoods, flood and insurance checks, association rules and the commercial market, city by city, plus a page for every Florida county." />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {FEATURED_AREAS.map((slug) => AREAS.find((x) => x.slug === slug)!).map((a, i) => (
            <Reveal key={a.slug} delay={i * 0.05}>
              <Link href={`/areas/${a.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-ink">
                <Image src={a.image} alt={a.imageAlt} fill sizes="(min-width:1024px) 20vw, 50vw" className="object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-90" />
                <span className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <span className="block font-display text-2xl">{a.name}</span>
                  <span className="text-sm text-white/75">{a.county}</span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          {AREAS.filter((a) => !FEATURED_AREAS.includes(a.slug)).map((a) => (
            <Link key={a.slug} href={`/areas/${a.slug}`} className="rounded-full border border-ink/15 bg-white/60 px-3 py-1.5 text-sm font-semibold hover:border-ink">{a.name}</Link>
          ))}
          <Link href="/areas" className="px-3 py-1.5 text-sm font-bold text-red hover:underline">All guides →</Link>
          <Link href="/areas/counties" className="px-3 py-1.5 text-sm font-bold text-red hover:underline">All 67 counties →</Link>
        </div>
      </Section>

      {/* Insights */}
      <Section tone="paper">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Heading eyebrow="Insights" title="Real estate guidance for Florida" />
          <Link href="/blog" className="font-bold text-red hover:underline">All articles →</Link>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {posts.map((p) => (
            <Link key={p.slug} href={`/blog/${p.slug}`} className="card group overflow-hidden transition hover:-translate-y-1">
              <div className="relative aspect-[16/10] bg-sand">
                <Image src={p.image} alt={p.imageAlt} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover" />
              </div>
              <div className="p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-red">{p.category}</p>
                <h3 className="mt-2 text-xl leading-snug group-hover:underline">{p.title}</h3>
                <p className="mt-2 text-sm text-muted">{p.readMins} min read</p>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <Section tone="white">
        <FaqList faqs={FAQS} />
      </Section>

      {/* Agents band */}
      <section className="border-y border-line bg-paper py-12">
        <div className="container-x flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <p className="eyebrow">For experienced Florida agents</p>
            <h2 className="mt-2 text-3xl">{HOME_RECRUITING.title}</h2>
            <div className="mt-4 max-w-3xl space-y-3 leading-relaxed text-muted">
              {HOME_RECRUITING.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href={HOME_RECRUITING.href} className="btn btn-ink whitespace-nowrap">{HOME_RECRUITING.cta}</Link>
          </div>
        </div>
      </section>

      <CtaBand title="Contact the appropriate division" body="Answer a few questions or call the office, Monday to Friday, 9 AM to 5 PM ET." primary={{ label: "Get started", href: "/get-started" }} location="home_cta_band" />
    </>
  );
}
