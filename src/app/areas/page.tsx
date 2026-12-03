import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/sections/Breadcrumbs";
import { CtaBand, Section } from "@/components/sections/Blocks";
import { AREAS, REGIONS } from "@/content/areas";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Florida Real Estate Market Guides by City | Prime 1 Realty",
  description: `Florida real estate guides for ${AREAS.length} cities and all 67 counties, from Miami, Orlando and Jacksonville to Naples, Pensacola and Key West.`,
  path: "/areas",
});

export default function Areas() {
  return (
    <>
      <section className="bg-paper pb-4 pt-10 md:pt-14">
        <div className="container-x">
          <Breadcrumbs items={[{ label: "Areas", href: "/areas" }]} />
          <h1 className="mt-5 text-[2.3rem] leading-tight md:text-5xl">Florida market guides</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">Prime 1 serves clients throughout Florida. Each guide covers the neighborhoods, flood and insurance questions, association rules and commercial market of one Florida city. Looking for a smaller town? <Link href="/areas/counties" className="font-semibold text-ink underline">Browse all 67 Florida counties</Link> and every community in them.</p>
        </div>
      </section>
      {REGIONS.map((region, ri) => (
        <Section key={region} tone={ri % 2 ? "white" : "paper"} className={ri === 0 ? "!pt-8" : ""}>
          <h2 className="text-3xl">{region}</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {AREAS.filter((a) => a.region === region).map((a) => (
              <Link key={a.slug} href={`/areas/${a.slug}`} className="card group overflow-hidden">
                <div className="relative aspect-[16/10] bg-sand">
                  <Image src={a.image} alt={a.imageAlt} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover" />
                </div>
                <div className="p-6">
                  <h3 className="text-2xl group-hover:underline">{a.name}</h3>
                  <p className="text-sm text-muted">{a.county}</p>
                  <p className="mt-3 line-clamp-3 text-muted">{a.lede}</p>
                </div>
              </Link>
            ))}
          </div>
        </Section>
      ))}
      <CtaBand title="Not sure which area fits?" body="Tell us your budget and lifestyle and we'll help you compare." primary={{ label: "Get started", href: "/get-started" }} location="areas_cta" />
    </>
  );
}
