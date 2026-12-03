import Image from "next/image";
import Link from "next/link";
import { TrackedLink } from "@/components/analytics/Tracked";
import { IconArrow, IconCheck, IconPhone } from "@/components/icons";
import { JsonLd } from "@/components/sections/JsonLd";
import { Section } from "@/components/sections/Blocks";
import { site } from "@/config/site";
import { AREAS } from "@/content/areas";
import type { LocalizedHome as Dict } from "@/content/i18n";
import { faqSchema } from "@/lib/schema";

const CITY_LINKS = ["miami", "orlando", "tampa", "jacksonville", "fort-lauderdale", "naples", "sarasota", "west-palm-beach", "cape-coral", "port-st-lucie", "key-west", "kissimmee"];

/** Spanish / German overview of the homepage. Links go to the English pages, which hold the forms and details. */
export function LocalizedHome({ t }: { t: Dict }) {
  const cities = CITY_LINKS.map((s) => AREAS.find((a) => a.slug === s)).filter((a) => a !== undefined);
  const addr = `${site.address.street}, ${site.address.city}, ${site.address.region} ${site.address.postal}`;
  return (
    <div lang={t.lang}>
      <JsonLd data={faqSchema(t.faqs)} />
      <section className="relative isolate overflow-hidden bg-ink text-white">
        <Image src="/images/blog/modern-florida-luxury-home-pool.jpg" alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-50" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/40" />
        <div className="container-x py-16 md:py-24">
          <p className="text-sm font-semibold uppercase tracking-wider text-white/70">{t.eyebrow}</p>
          <h1 className="mt-4 max-w-3xl text-[2.4rem] leading-[1.05] md:text-6xl">{t.h1}</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/80">{t.lede}</p>
          <ul className="mt-6 grid gap-2 text-white/90">
            {t.facts.map((f) => (
              <li key={f} className="flex items-center gap-2"><IconCheck size={18} className="text-red" /> {f}</li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <TrackedLink href="/get-started" custom="CtaBand" params={{ cta_location: `home_${t.lang}_hero` }} className="btn btn-red">
              {t.primary} <IconArrow size={18} />
            </TrackedLink>
            <TrackedLink href={site.phone.href} event="Contact" params={{ method: "phone", cta_location: `home_${t.lang}_hero` }} className="btn border border-white/30 text-white hover:bg-white/10">
              <IconPhone size={18} /> {t.call} {site.phone.display}
            </TrackedLink>
          </div>
          <p className="mt-6 max-w-2xl text-sm text-white/60">{t.siteNote}</p>
        </div>
      </section>

      <Section tone="white">
        <h2 className="text-3xl md:text-4xl">{t.servicesTitle}</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {t.services.map((s) => (
            <Link key={s.href} href={s.href} hrefLang="en" className="card group flex flex-col p-6">
              <h3 className="text-2xl group-hover:underline">{s.title}</h3>
              <p className="mt-2 flex-1 text-muted">{s.body}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-red">{t.more} <IconArrow size={16} /></span>
            </Link>
          ))}
        </div>
      </Section>

      <Section tone="paper">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl">{t.whoQ}</h2>
          <p className="mt-4 text-lg leading-relaxed text-[#3b3e44]">{t.whoA}</p>
        </div>
      </Section>

      <Section tone="white">
        <h2 className="text-3xl">{t.areasTitle}</h2>
        <p className="mt-3 max-w-2xl text-muted">{t.areasIntro}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {cities.map((a) => (
            <Link key={a.slug} href={`/areas/${a.slug}`} hrefLang="en" className="rounded-full border border-line px-4 py-2 font-semibold hover:border-ink">{a.name}</Link>
          ))}
          <Link href="/areas" hrefLang="en" className="rounded-full bg-ink px-4 py-2 font-semibold text-white">{t.allAreas}</Link>
        </div>
      </Section>

      <Section tone="paper">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl">{t.contactTitle}</h2>
            <dl className="mt-6 grid gap-4">
              <div>
                <dt className="text-sm font-semibold uppercase tracking-wide text-muted">{t.phoneLabel}</dt>
                <dd><TrackedLink href={site.phone.href} event="Contact" params={{ method: "phone", cta_location: `home_${t.lang}_contact` }} className="text-xl font-bold underline">{site.phone.display}</TrackedLink> <span className="block text-sm text-muted">{t.callsOnly}</span></dd>
              </div>
              <div>
                <dt className="text-sm font-semibold uppercase tracking-wide text-muted">{t.emailLabel}</dt>
                <dd><a href={`mailto:${site.email}`} className="font-semibold underline">{site.email}</a></dd>
              </div>
              <div>
                <dt className="text-sm font-semibold uppercase tracking-wide text-muted">{t.hoursLabel}</dt>
                <dd>{t.hours}<span className="block text-sm text-muted">{t.emergency}</span></dd>
              </div>
              <div>
                <dt className="text-sm font-semibold uppercase tracking-wide text-muted">{t.officeLabel}</dt>
                <dd>{addr}</dd>
              </div>
            </dl>
          </div>
          <div>
            <h2 className="text-3xl">{t.faqTitle}</h2>
            <div className="mt-6 divide-y divide-line rounded-[var(--radius-card)] border border-line bg-white">
              {t.faqs.map((f, i) => (
                <details key={f.q} className="px-5 md:px-6" open={i === 0}>
                  <summary className="py-5 text-left"><h3 className="inline font-sans text-[1.05rem] font-semibold leading-snug">{f.q}</h3></summary>
                  <p className="-mt-1 pb-5 leading-relaxed text-[#3b3e44]">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <section className="bg-ink py-16 text-white">
        <div className="container-x flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-[2rem] leading-tight md:text-[2.5rem]">{t.ctaTitle}</h2>
            <p className="mt-3 max-w-xl text-lg text-white/75">{t.ctaBody}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <TrackedLink href="/get-started" custom="CtaBand" params={{ cta_location: `home_${t.lang}_cta` }} className="btn btn-red">{t.primary}</TrackedLink>
            <TrackedLink href={site.phone.href} event="Contact" params={{ method: "phone", cta_location: `home_${t.lang}_cta` }} className="btn border border-white/30 text-white hover:bg-white/10"><IconPhone size={18} /> {site.phone.display}</TrackedLink>
          </div>
        </div>
      </section>
    </div>
  );
}
