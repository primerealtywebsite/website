import Image from "next/image";
import Link from "next/link";
import { TrackedLink } from "@/components/analytics/Tracked";
import { Breadcrumbs } from "@/components/sections/Breadcrumbs";
import { CtaBand, Heading, Section } from "@/components/sections/Blocks";
import { people, realEstateAdvisors, site, type PersonKey } from "@/config/site";
import { pageMeta } from "@/lib/seo";
import { RealtorMark } from "./RealtorMark";

export const metadata = pageMeta({
  title: "Leadership & Team | Prime 1 Realty & Property Management",
  description: "Meet Prime 1 Realty’s real estate advisors and the leadership and operations team supporting brokerage and property management in Florida.",
  path: "/team",
});

function Initials({ name }: { name: string }) {
  return (
    <div className="grid h-full w-full place-items-center bg-gradient-to-br from-ink-3 to-ink font-display text-6xl text-white">
      {name.split(" ").map((n) => n[0]).join("")}
    </div>
  );
}

function TeamCards({ members }: { members: readonly (typeof people)[PersonKey][] }) {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {members.map((p) => (
        <Link key={p.slug} href={`/team/${p.slug}`} className="card group grid overflow-hidden sm:grid-cols-[200px_1fr] lg:grid-cols-1 lg:content-start">
          <div className="relative aspect-square bg-sand sm:self-start">
            {p.image ? <Image src={p.image} alt={`${p.name}, ${p.role}`} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 200px, 100vw" className="object-cover" /> : <Initials name={p.name} />}
          </div>
          <div className="p-6">
            <h3 className="flex flex-wrap items-center gap-x-5 gap-y-2 text-2xl">
              <span className="group-hover:underline">{p.name}</span>
              {"realtorMember" in p && p.realtorMember && <RealtorMark />}
            </h3>
            <p className="mt-1 font-semibold text-red">{p.role}</p>
            <p className="mt-3 line-clamp-4 text-muted">{p.bio[0]}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function Team() {
  return (
    <>
      <section className="bg-paper pb-4 pt-10 md:pt-14">
        <div className="container-x">
          <Breadcrumbs items={[{ label: "Team", href: "/team" }]} />
          <h1 className="mt-5 text-[2.3rem] leading-tight md:text-5xl">Leadership and team</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">Meet the real estate advisors, brokerage leadership, and property management team at Prime 1.</p>
          <Link href="#residentialagents" className="mt-4 inline-block font-semibold text-red underline-offset-4 hover:underline">Meet our real estate advisors</Link>
        </div>
      </section>
      <Section tone="paper" className="!pt-8">
        <h2 className="sr-only">Leadership and operations</h2>
        <TeamCards members={[people.antony, people.jennifer, people.gabrielle]} />
      </Section>
      <Section tone="white" id="residentialagents" className="scroll-mt-24">
        <Heading title="Real Estate Advisors" />
        <div className="mt-8">
          <TeamCards members={realEstateAdvisors} />
        </div>
      </Section>
      <Section tone="paper">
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
