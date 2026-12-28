import { connection } from "next/server";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { LostLinkForm } from "@/components/join/FlowForms";
import { FlowLoading, FlowShell, Notice } from "@/components/join/Shell";
import { IconDoc } from "@/components/icons";
import { site } from "@/config/site";
import { COMMERCIAL_PLATFORM_POLICY } from "@/config/offer";
import { TRANSITION, VO_CHECKLIST } from "@/content/transition";
import { officeDocumentLinks, packetVersionFor, ACTIVE_PACKET_VERSION, ACTIVE_RESOURCE_VERSION, LEGACY_PACKET_VERSION, PACKET_DOCS } from "@/lib/onboarding-docs";
import { readOfficeAgent } from "@/lib/advisor-access/store";
import { pageMeta } from "@/lib/seo";
import { studioMode } from "@/lib/listing-studio/store";
import { brokerAuthenticated } from "@/lib/listing-studio/auth";
import { pipelineMode } from "@/lib/recruiting/pipeline-store";
import { commercialWorkspaceAllowed } from "@/lib/commercial-workspace/access";

export const metadata = pageMeta({ title: "Virtual Office | Prime 1 Realty", description: "Virtual Office for affiliated Prime 1 Realty agents.", path: "/virtual-office", noindex: true });

const TOOLS = [
  { name: "MoxiWorks (CRM, website, marketing)", href: "https://sso.moxiworks.com/", how: "Accept the MoxiWorks invitation sent to your company email, then sign in with that email." },
  { name: "SkySlope (transactions) & DigiSign", href: "https://app.skyslope.com/", how: "Accept the SkySlope invitation sent to your company email. Submit every contract here for transaction coordination." },
  { name: "Company email (Google Workspace)", href: "https://mail.google.com/", how: "Sign in with your @prime1realty.net address and the temporary password the office gives you." },
  { name: "ADP (commission payments)", href: "https://my.adp.com/", how: "Activate your account from the ADP invitation, then complete your commission payment and direct deposit forms." },
  { name: "Prime 1 Store", href: "https://www.markful.com/prime-1-realty", how: "Order Prime 1 business cards, name badges and branded apparel through Markful." },
];

export default function Page(props: PageProps<"/virtual-office">) {
  return (
    <Suspense fallback={<FlowLoading />}>
      <Office searchParams={props.searchParams} />
    </Suspense>
  );
}

function SignOut({ role }: { role: "broker" | "agent" }) {
  return <form method="post" action="/api/virtual-office/sign-out">
    <input type="hidden" name="role" value={role} />
    <button type="submit" className="font-semibold underline">Sign out of this device</button>
  </form>;
}

function BrokerOffice() {
  const commercialWorkspace = process.env.COMMERCIAL_WORKSPACE_ACTIVATED === "true";
  const commercialStudio = commercialWorkspace && process.env.COMMERCIAL_STUDIO_ACTIVATED === "true";
  const recruiting = pipelineMode() !== "disabled";
  return (
    <FlowShell eyebrow="Broker Office" title="Prime 1 Virtual Office" intro="Broker of Record access · independently verified.">
      <div className="card p-5 md:p-6">
        <h2 className="font-sans text-lg font-bold">Broker workspace</h2>
        <p className="mt-1 text-muted">{site.recruiting.name}, Broker of Record</p>
        <ul className="mt-3 space-y-3">
          <li><a href="/virtual-office/listing-studio" className="font-semibold text-red underline">Residential Listing Presentation Studio</a></li>
          <li><a href="/broker-office/advisors" className="font-semibold text-red underline">Advisor access &amp; record reconciliation</a></li>
          <li>{recruiting ? <a href="/broker-office/recruiting" className="font-semibold text-red underline">Recruiting Desk</a> : <span className="text-muted">Recruiting Desk is not activated.</span>}</li>
          <li>{commercialStudio ? <a href="/virtual-office/commercial-listing-studio" className="font-semibold text-red underline">Commercial Listing Presentation Studio</a> : <span className="text-muted">Commercial Listing Presentation Studio is not activated.</span>}</li>
          <li className="text-muted">{commercialWorkspace ? "Commercial advisor workspace uses individual broker authorization." : "Commercial advisor workspace is not activated."}</li>
        </ul>
      </div>
      <div className="card p-5 md:p-6">
        <h2 className="font-sans text-lg font-bold">Current agreement packet</h2>
        <p className="mt-1 text-sm text-muted">Release {ACTIVE_PACKET_VERSION}. These are the current brokerage packet documents, not individual signed agreements or signature records.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {PACKET_DOCS.filter(d => d.sign).map(d => <li key={d.slug}><a href={`/api/agent-docs?f=${d.slug}&broker=1`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg border border-line px-3 py-2.5 text-sm font-semibold hover:border-ink"><IconDoc size={16} className="shrink-0 text-red" /> {d.title}</a></li>)}
        </ul>
      </div>
      <div className="card p-5 md:p-6">
        <h2 className="font-sans text-lg font-bold">Brokerage resources</h2>
        <p className="mt-1 text-sm text-muted">Resource release: {ACTIVE_RESOURCE_VERSION}. The same current reference material is available to affiliated advisors.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {PACKET_DOCS.filter(d => !d.sign).map(d => <li key={d.slug}><a href={`/api/agent-docs?f=${d.slug}&broker=1&current=1`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg border border-line px-3 py-2.5 text-sm font-semibold hover:border-ink"><IconDoc size={16} className="shrink-0 text-red" /> {d.title}</a></li>)}
        </ul>
      </div>
      <div className="card p-5 md:p-6">
        <h2 className="font-sans text-lg font-bold">Advisor onboarding checklist</h2>
        <div className="mt-3 grid gap-5 sm:grid-cols-2">
          {VO_CHECKLIST.map(g => <div key={g.group}><h3 className="font-sans text-sm font-bold uppercase tracking-wider text-muted">{g.group}</h3><ul className="mt-2 space-y-1.5 text-[0.95rem]">{g.items.map(i => <li key={i} className="flex gap-2"><span className="mt-1 size-3.5 shrink-0 rounded border-[1.5px] border-ink/40" />{i}</li>)}</ul></div>)}
        </div>
      </div>
      <div className="card p-5 md:p-6">
        <h2 className="font-sans text-lg font-bold">Brokerage tools</h2>
        <ul className="mt-3 space-y-3">{TOOLS.map(t => <li key={t.name}><a href={t.href} target="_blank" rel="noopener" className="font-semibold text-red underline">{t.name}</a><p className="text-sm text-muted">{t.how}</p></li>)}</ul>
        <p className="mt-3 text-sm text-muted">{COMMERCIAL_PLATFORM_POLICY}</p>
      </div>
      <details className="card p-5 md:p-6">
        <summary className="cursor-pointer font-sans text-lg font-bold">Advisor transition instructions</summary>
        <div className="mt-4 space-y-5">{TRANSITION.map(s => <div key={s.title}><h3 className="font-sans font-bold">{s.title}</h3><ul className="mt-2 list-disc space-y-1.5 pl-5 text-[0.95rem]">{s.items.map(i => <li key={i}>{i}</li>)}</ul></div>)}</div>
      </details>
      <SignOut role="broker" />
    </FlowShell>
  );
}

async function Office({ searchParams }: Pick<PageProps<"/virtual-office">, "searchParams">) {
  await connection(); // token expiry uses the current time: render per request
  const sp = await searchParams;
  if (await brokerAuthenticated()) return <BrokerOffice />;
  const token = (await cookies()).get("p1_vo")?.value ?? "";
  const tok = await readOfficeAgent(token);

  if (!tok) {
    return (
      <FlowShell eyebrow="Virtual Office Login" title="Prime 1 Virtual Office" intro="Independent access for the Broker of Record and affiliated Prime 1 Realty agents.">
        {studioMode() !== "disabled" && <div className="card p-5 md:p-6"><h2 className="font-sans text-lg font-bold">Broker of Record</h2><p className="mt-1 text-muted">Use your own verified access code. This does not require an advisor invitation.</p><a href="/virtual-office/listing-studio" className="mt-3 inline-block font-semibold text-red underline">Broker access</a></div>}
        {sp.invalid && <Notice tone="warn">That Virtual Office link is not valid. Request a new one below.</Notice>}
        <div className="card p-5 md:p-6">
          <h2 className="font-sans text-lg font-bold">Open your Virtual Office</h2>
          <p className="mt-1 text-muted">Use the &ldquo;Open my Virtual Office&rdquo; button in your Prime 1 welcome email. This device then remembers you.</p>
          <h3 className="mt-6 font-sans font-bold">Lost your link or using a new device?</h3>
          <div className="mt-3"><LostLinkForm /></div>
        </div>
        <div className="card p-5 md:p-6">
          <h2 className="font-sans text-lg font-bold">Already set up? Go straight to a tool</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {TOOLS.slice(0, 3).map((t) => <li key={t.name}><a href={t.href} target="_blank" rel="noopener" className="font-semibold underline">{t.name}</a></li>)}
          </ul>
        </div>
        <Notice>Interested in joining Prime 1? Start at <a href="/join" className="font-semibold underline">prime1realty.net/join</a>.</Notice>
      </FlowShell>
    );
  }

  const a = tok.a;
  const docs = officeDocumentLinks("", token);
  const packetVersion = tok.voGeneration ? null : packetVersionFor(tok);
  const signedDocs = tok.voGeneration ? [] : docs.filter(d => d.sign);
  const resources = docs.filter(d => !d.sign);
  const showCommercial = a.track !== "residential";
  return (
    <FlowShell eyebrow={`Virtual Office · ${a.id}`} title={`Welcome to Prime 1, ${a.first}`} intro="Your agreement records, onboarding checklist, brokerage resources and tools, in one place.">
      <div className="card p-5 md:p-6">
        <h2 className="font-sans text-lg font-bold">Your broker</h2>
        <p className="mt-1">{site.recruiting.name}, Broker of Record, oversees brokerage matters. Contact for brokerage questions: <a href={`mailto:${site.recruiting.email}`} className="font-semibold underline">{site.recruiting.email}</a> · <a href={site.phone.href} className="font-semibold underline">{site.phone.display}</a>.</p>
        <p className="mt-2 text-sm text-muted">Administrative questions (records, accounts, paperwork): <a href={`mailto:${site.email}`} className="underline">{site.email}</a>, {site.hours.label}.</p>
      </div>

      {studioMode() !== "disabled" && a.track !== "commercial" && <div className="card p-5 md:p-6"><h2 className="font-sans text-lg font-bold">Residential listing presentations</h2><p className="mt-1 text-muted">Prepare and submit an approved Prime 1 presentation for broker review. No seller delivery or marketing expense is authorized by a draft.</p><a href="/virtual-office/listing-studio" className="mt-3 inline-block font-semibold text-red underline">Open Listing Presentation Studio</a></div>}
      {commercialWorkspaceAllowed(tok) && <div className="card p-5 md:p-6"><h2 className="font-sans text-lg font-bold">Commercial listing preparation</h2><p className="mt-1 text-muted">Prepare a commercial sale or leasing engagement for broker review. Buildout access and marketing authorization remain separate.</p><a href="/virtual-office/commercial-workspace" className="mt-3 inline-block font-semibold text-red underline">Open Commercial Listing Workspace</a>{studioMode() !== "disabled" && process.env.COMMERCIAL_STUDIO_ACTIVATED === "true" && <p><a href="/virtual-office/commercial-listing-studio" className="mt-3 inline-block font-semibold text-red underline">Open Commercial Listing Presentation Studio</a></p>}</div>}
      <div className="card p-5 md:p-6">
        <h2 className="font-sans text-lg font-bold">Your agreement packet and signature record</h2>
        <p className="mt-2 text-sm text-muted">The packet links show the contract and handbook as presented for signing, not an individually executed PDF. For the executed copies, contact the Broker.</p>
        <p className="mt-1 text-sm text-muted">Packet version: {packetVersion ?? "Verification required"}. {tok.sig ? `Signature recorded for ${tok.sig.name} on ${new Date(tok.sig.at).toLocaleDateString("en-US", { dateStyle: "long" })}.` : "Signature evidence requires verification."} {tok.aff ? `Affiliation confirmed ${new Date(tok.aff.at).toLocaleDateString("en-US", { dateStyle: "long" })}.` : ""}</p>
        {tok.sig && <p className="mt-2"><a href="/api/virtual-office/signature-record" className="font-semibold underline">Download your recorded signature evidence</a></p>}
        {(!tok.sig?.docs || !packetVersion || packetVersion === LEGACY_PACKET_VERSION) && <Notice tone="warn">{tok.voGeneration ? "Your managed access does not establish a signature or payment record. Request your individually executed copies from the broker." : "This is the legacy agreement record, retained without alteration. Contact the broker for your individually executed copies and any approved corrective amendment. Do not sign a replacement without broker instructions."}</Notice>}
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {signedDocs.map((d) => <li key={d.slug}><a href={d.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg border border-line px-3 py-2.5 text-sm font-semibold hover:border-ink"><IconDoc size={16} className="shrink-0 text-red" /> {d.title}</a></li>)}
        </ul>
      </div>

      <div className="card p-5 md:p-6">
        <h2 className="font-sans text-lg font-bold">Brokerage resources</h2>
        <p className="mt-1 text-sm text-muted">Resource release: {ACTIVE_RESOURCE_VERSION}. Reference material is separate from your signed agreement; it does not amend your compensation or fees.</p>
        {ACTIVE_RESOURCE_VERSION === LEGACY_PACKET_VERSION && <Notice tone="warn">Legacy reference material is being reconciled. Confirm requirements with the broker before relying on a conflicting instruction.</Notice>}
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {resources.map((d) => <li key={d.slug}><a href={d.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg border border-line px-3 py-2.5 text-sm font-semibold hover:border-ink"><IconDoc size={16} className="shrink-0 text-red" /> {d.title}</a></li>)}
        </ul>
      </div>

      <div className="card p-5 md:p-6">
        <h2 className="font-sans text-lg font-bold">Onboarding checklist</h2>
        <div className="mt-3 grid gap-5 sm:grid-cols-2">
          {VO_CHECKLIST.filter((g) => showCommercial || !g.group.startsWith("Commercial")).map((g) => (
            <div key={g.group}>
              <h3 className="font-sans text-sm font-bold uppercase tracking-wider text-muted">{g.group}</h3>
              <ul className="mt-2 space-y-1.5 text-[0.95rem]">{g.items.map((i) => <li key={i} className="flex gap-2"><span className="mt-1 size-3.5 shrink-0 rounded border-[1.5px] border-ink/40" />{i}</li>)}</ul>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-5 md:p-6">
        <h2 className="font-sans text-lg font-bold">Brokerage tools: how to get access</h2>
        <ul className="mt-3 space-y-3">
          {TOOLS.map((t) => (
            <li key={t.name}><a href={t.href} target="_blank" rel="noopener" className="font-semibold text-red underline">{t.name}</a><p className="text-sm text-muted">{t.how}</p></li>
          ))}
          {showCommercial && <li><p className="font-semibold">Buildout commercial marketing</p><p className="text-sm text-muted">{COMMERCIAL_PLATFORM_POLICY} Submit approved listing information to the broker. Only individually authorized users sign in to Buildout.</p></li>}
        </ul>
      </div>

      <details className="card p-5 md:p-6">
        <summary className="cursor-pointer font-sans text-lg font-bold">Transition instructions (license, MLS, listings, pendings, technology)</summary>
        <div className="mt-4 space-y-5">
          {TRANSITION.map((s) => (
            <div key={s.title}><h3 className="font-sans font-bold">{s.title}</h3><ul className="mt-2 list-disc space-y-1.5 pl-5 text-[0.95rem]">{s.items.map((i) => <li key={i}>{i}</li>)}</ul></div>
          ))}
        </div>
      </details>

      <SignOut role="agent" />
      <Notice>Corporate office (optional): if you plan to use it, schedule your first visit with the office for orientation and building access. After that, use the office without scheduling each visit.</Notice>
    </FlowShell>
  );
}
