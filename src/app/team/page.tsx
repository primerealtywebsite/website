import Image from "next/image";
import Link from "next/link";
import { TrackedLink } from "@/components/analytics/Tracked";
import { Breadcrumbs } from "@/components/sections/Breadcrumbs";
import { CtaBand, Heading, Section } from "@/components/sections/Blocks";
import { people, site } from "@/config/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Leadership & Team | Prime 1 Realty & Prime 1 Property Management",
  description: "Prime 1 leadership: Owner, Broker of Record and Designated CAM Antony Oseitutu, Licensed Community Association Manager Jennifer M. Rivera, and administrative and brokerage support Gabrielle Ortiz.",
  path: "/team",
});

function Initials({ name }: { name: string }) {
  return (
    <div className="grid h-full w-full place-items-center bg-gradient-to-br from-ink-3 to-ink font-display text-6xl text-white">
      {name.split(" ").map((n) => n[0]).join("")}
    </div>
  );
}

export default function Team() {
  const list = [people.antony, people.jennifer, people.gabrielle];
  return (
    <>
      <section className="bg-paper pb-4 pt-10 md:pt-14">
        <div className="container-x">
          <Breadcrumbs items={[{ label: "Team", href: "/team" }]} />
          <h1 className="mt-5 text-[2.3rem] leading-tight md:text-5xl">Leadership and team</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">Licensed leadership for brokerage and community association management, supported by dedicated administrative staff.</p>
        </div>
      </section>
      <Section tone="paper" className="!pt-8">
        <div className="grid gap-6 md:grid-cols-2">
          {list.map((p) => (
            <Link key={p.slug} href={`/team/${p.slug}`} className="card group grid overflow-hidden sm:grid-cols-[200px_1fr]">
              <div className="relative aspect-square bg-sand sm:aspect-auto sm:min-h-[240px]">
                {p.image ? <Image src={p.image} alt={`${p.name}, ${p.role}`} fill sizes="200px" className="object-cover object-top" /> : <Initials name={p.name} />}
              </div>
              <div className="p-6">
                <h2 className="text-2xl group-hover:underline">{p.name}</h2>
                <p className="mt-1 font-semibold text-red">{p.role}</p>
                <p className="mt-3 line-clamp-4 text-muted">{p.bio[0]}</p>
              </div>
            </Link>
          ))}
        </div>
      </Section>
      <Section tone="white" id="residentialagents">
        <div className="grid gap-6 md:grid-cols-2" id="commercialagents">
          <div className="rounded-[var(--radius-card)] border border-line p-6">
            <Heading as="h3" title="Real estate professionals" intro="Prime 1 affiliates experienced, producing residential and commercial real estate professionals throughout Florida as independent contractors." />
            <div className="mt-6 flex flex-wrap gap-3">
              <TrackedLink href="/join" className="btn btn-ink">Affiliation details</TrackedLink>
            </div>
          </div>
          <div className="rounded-[var(--radius-card)] border border-line p-6">
            <Heading as="h3" title="Contact Prime 1" intro="Residential, commercial and management inquiries are routed to the responsible division." />
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/get-started" className="btn btn-red">Get started</Link>
              <TrackedLink href={site.phone.href} event="Contact" params={{ method: "phone", cta_location: "team" }} className="btn btn-ghost">Call {site.phone.display}</TrackedLink>
            </div>
          </div>
        </div>
      </Section>
      <CtaBand title="Contact the appropriate division" body="Residential brokerage, commercial real estate and property management." primary={{ label: "Get started", href: "/get-started" }} location="team_cta_band" />
    </>
  );
}
