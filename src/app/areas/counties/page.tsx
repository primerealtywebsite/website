import Link from "next/link";
import { Breadcrumbs } from "@/components/sections/Breadcrumbs";
import { CtaBand, Section } from "@/components/sections/Blocks";
import { REGIONS } from "@/content/areas";
import { COUNTIES } from "@/content/counties";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "All 67 Florida Counties: Real Estate & HOA Management | Prime 1",
  description: "Prime 1 serves all 67 Florida counties. Find your county and city, from Miami-Dade and Broward to Duval, Orange, Hillsborough, Lee and the Panhandle.",
  path: "/areas/counties",
  image: "/og/areas.jpg",
});

export default function Counties() {
  return (
    <>
      <section className="bg-paper pb-4 pt-10 md:pt-14">
        <div className="container-x">
          <Breadcrumbs items={[{ label: "Areas", href: "/areas" }, { label: "Counties", href: "/areas/counties" }]} />
          <h1 className="mt-5 text-[2.3rem] leading-tight md:text-5xl">Real estate and property management in all 67 Florida counties</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">Prime 1 Realty and Prime 1 Property Management serve clients throughout Florida. Find your county to see its cities and communities, what to check before you buy, and how to reach a licensed professional.</p>
        </div>
      </section>
      {REGIONS.map((region, ri) => (
        <Section key={region} tone={ri % 2 ? "white" : "paper"} className={ri === 0 ? "!pt-8" : ""}>
          <h2 className="text-3xl">{region}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {COUNTIES.filter((c) => c.region === region).map((c) => (
              <Link key={c.slug} href={`/areas/counties/${c.slug}`} className="card group p-5">
                <h3 className="text-xl group-hover:underline">{c.name}</h3>
                <p className="text-sm text-muted">County seat: {c.seat}</p>
                <p className="mt-2 line-clamp-2 text-sm text-muted">{c.cities.join(", ")}</p>
              </Link>
            ))}
          </div>
        </Section>
      ))}
      <CtaBand title="Don't see your community?" body="We serve clients anywhere in Florida. Tell us where the property is." primary={{ label: "Get started", href: "/get-started" }} location="counties_cta" />
    </>
  );
}
