import { integratedBillingEnabled } from "@/lib/recruiting/integrated-billing-config";
import { connection } from "next/server";
import { Suspense } from "react";
import { BrokerConfirmForm, DecisionForm } from "@/components/join/FlowForms";
import { FlowLoading, FlowShell, Notice, NotAvailable } from "@/components/join/Shell";
import { brokerAuthenticated } from "@/lib/listing-studio/auth";
import { readBroker } from "@/lib/recruiting/token";
import { dbprLink } from "@/lib/recruiting/workflow";
import { DBPR_HOME, DBPR_CONTACT } from "@/config/dbpr";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Broker Review | Prime 1 Realty", description: "Broker decision", path: "/join/review", noindex: true });

export default function Page(props: PageProps<"/join/review">) {
  return (
    <Suspense fallback={<FlowLoading />}>
      <Review searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Review({ searchParams }: Pick<PageProps<"/join/review">, "searchParams">) {
  await connection(); // token expiry uses the current time: render per request
  const { t } = await searchParams;
  const token = typeof t === "string" ? t : "";
  if (!(await brokerAuthenticated())) return <FlowShell eyebrow="Broker access" title="Broker sign-in required" intro="Sign in privately with the Broker of Record access code, then reopen your review email."><a className="btn btn-ink" href="/virtual-office/listing-studio">Open secure Broker sign-in</a></FlowShell>;
  const b = readBroker(token);
  if (!b) return <NotAvailable what="This broker review page" />;
  const a = b.a;
  const facts: [string, string][] = [
    ["Record", a.id],
    ["Email", a.email],
    ["Phone", a.phone],
    ["License", `${a.licenseType} ${a.license}`],
    ["Track", a.track],
    ["Markets", a.market ?? ""],
    ["Source", a.source ?? ""],
  ];

  if (b.act) {
    return (
      <FlowShell eyebrow={`Broker action · ${a.id}`} title={b.act === "affiliate" ? `Confirm ${a.first} ${a.last}'s license is affiliated` : `Record ${a.first} ${a.last}'s onboarding fee`}>
        <div className="card p-5 md:p-6">
          <dl className="grid gap-1 text-[0.95rem]">{facts.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex gap-3"><dt className="w-28 shrink-0 text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
          {b.act === "affiliate" && <p className="mt-4 text-sm">Check <a href={dbprLink()} target="_blank" rel="noopener noreferrer" className="font-semibold text-red underline">DBPR license search</a> for {a.license}. Choose Search by License Number, then Submit. If the link fails, select Verify a License on the <a href={DBPR_HOME} target="_blank" rel="noopener noreferrer" className="font-semibold underline">official DBPR homepage</a>. Confirm only when the record shows Prime 1 Realty as the employing broker. If verification is unavailable, do not confirm affiliation.</p>}
        </div>
        <div className="card p-5 md:p-6"><BrokerConfirmForm t={token} act={b.act} /></div>
      </FlowShell>
    );
  }

  return (
    <FlowShell eyebrow={`Broker review · ${a.id}`} title={`${a.first} ${a.last}`} intro="The complete record is in your application email. Decide here; the applicant and the office are notified automatically.">
      <div className="card p-5 md:p-6">
        <dl className="grid gap-1 text-[0.95rem]">{facts.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex gap-3"><dt className="w-28 shrink-0 text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
        {b.flags.length > 0 && (
          <ul className="mt-4 space-y-1.5 rounded-xl bg-red-soft p-4 text-sm text-red-deep">
            {b.flags.map((f) => <li key={f}>• {f}</li>)}
          </ul>
        )}
        <a href={dbprLink()} target="_blank" rel="noopener noreferrer" className="btn btn-ink mt-5">Open DBPR license search</a>
        <p className="mt-2 text-xs text-muted">Choose Search by License Number, then Submit. Enter {a.license}, select Real Estate if needed, and match the applicant&apos;s name, license, status and disciplinary record. The broker records the result manually.
        </p>
        <p className="mt-2 text-sm text-muted">If the link fails, open the <a href={DBPR_HOME} target="_blank" rel="noopener noreferrer" className="font-semibold underline">official DBPR homepage</a> and select Verify a License. If the portal is unavailable, <a href={DBPR_CONTACT} target="_blank" rel="noopener noreferrer" className="font-semibold underline">contact DBPR</a> or leave the application pending. Do not approve or request payment until verification is complete.</p>
      </div>
      <div className="card p-5 md:p-6"><DecisionForm t={token} requireNewBilling={integratedBillingEnabled()} /></div>
      <Notice>Approving sends the agent their personal onboarding link (sign, pay, transfer). Declining sends a neutral decline; no agreement was issued and nothing was charged. If you approve and later need to withdraw, ask for {a.id} to be added to REVOKED_APPLICANTS.</Notice>
    </FlowShell>
  );
}
