import { integratedBillingEnabled, integratedBillingMode } from "@/lib/recruiting/integrated-billing-config";
import { connection } from "next/server";
import { Suspense } from "react";
import { PayStep, SignForm, MonthlyPaymentForm } from "@/components/join/FlowForms";
import { FlowLoading, FlowShell, Notice, NotAvailable, StepCard } from "@/components/join/Shell";
import { OFFER, usd } from "@/config/offer";
import { TRANSITION } from "@/content/transition";
import { packetLinks, signingOpen, packetVersionFor, ACTIVE_PACKET_VERSION } from "@/lib/onboarding-docs";
import { handbookAcksFor, paymentLinkUrl, paymentMode, signHashes, signingDigest } from "@/lib/recruiting/steps";
import { verifiedApproval } from "@/lib/recruiting/approval-gate";
import { readRecruitingAgent } from "@/lib/advisor-access/store";
import { BROKER } from "@/lib/recruiting/workflow";
import { site } from "@/config/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Onboarding | Prime 1 Realty", description: "Approved agent onboarding.", path: "/join/onboarding", noindex: true });

export default function Page(props: PageProps<"/join/onboarding">) {
  return (
    <Suspense fallback={<FlowLoading />}>
      <Onboarding searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Onboarding({ searchParams }: Pick<PageProps<"/join/onboarding">, "searchParams">) {
  await connection(); // token expiry uses the current time: render per request
  const sp = await searchParams;
  const token = typeof sp.t === "string" ? sp.t : "";
  // Pending and declined applicants never hold an approved link, so they stop here.
  const tok = await readRecruitingAgent(token, ["approved", "signed", "paid", "affiliated"]);
  if (!tok) return <NotAvailable what="Signing, the onboarding payment, signed documents and license transfer instructions" />;
  const { a, st } = tok;
  const docs = packetLinks("", token);
  const signDocs = docs.filter((d) => d.slug === "independent-contractor-agreement" || d.slug === "independent-contractor-handbook");
  const failed = sp.payment === "failed";
  const returned=typeof sp.billing==="string";
  const version = packetVersionFor(tok);
  const maySign = st === "approved" && signingOpen() && version === ACTIVE_PACKET_VERSION && await verifiedApproval(tok, "sign");
  const reviewedDigest = maySign && version ? signingDigest(await signHashes(version)) : "";

  return (
    <FlowShell eyebrow={`Approved · Record ${a.id}`} title={`Welcome, ${a.first}. Your onboarding steps`} intro="Complete each step in order. This page is personal to you.">
      <StepCard n={1} title="Broker approval" state="done" />
      <StepCard n={2} title="Review and e-sign the agreement and handbook acknowledgment" state={st === "approved" ? "current" : "done"}>
        {st === "approved" && !maySign ? (
          <Notice>Please contact the office for the current broker-approved signing packet. Your application remains active.</Notice>
        ) : st === "approved" ? (
          <SignForm packetVersion={version!} reviewedDigest={reviewedDigest} t={token} name={`${a.first} ${a.last}`} acks={handbookAcksFor(version!)} docs={signDocs} />
        ) : (
          <p className="text-[0.95rem] text-muted">Signed by {tok.sig?.name} on {tok.sig ? new Date(tok.sig.at).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "long", timeStyle: "short" }) : ""} ET. A copy of the signature record was emailed to you.</p>
        )}
      </StepCard>
      <StepCard n={3} title={`Pay the ${usd(OFFER.fees.onboarding)} onboarding fee`} state={st === "approved" ? "locked" : st === "signed" ? "current" : "done"}>
        {st === "signed" ? (
          <>
            {failed && <Notice tone="warn">Your last payment attempt did not go through and no charge was made. You can try again below. The office was notified and can help.</Notice>}
            <div className={failed ? "mt-4" : ""}><PayStep t={token} mode={paymentMode()} amount={usd(OFFER.fees.onboarding)} payUrl={paymentLinkUrl()} broker={BROKER.name} phone={site.phone.display} returned={returned} testOnly={integratedBillingMode()!=="live"} /></div>
          </>
        ) : st === "approved" ? (
          <p className="text-[0.95rem] text-muted">Available after your broker approval and electronic signature.</p>
        ) : (
          <p className="text-[0.95rem] text-muted">Paid{tok.pay?.mode === "sandbox" ? " (sandbox test, no charge)" : ""}. Reference {tok.pay?.ref}.</p>
        )}
      </StepCard>
      <StepCard n={4} title="License transfer and moving your business" state={st === "paid" ? "current" : st === "affiliated" ? "done" : "locked"}>
        <div className="space-y-5">
          {TRANSITION.map((s) => (
            <div key={s.title}>
              <h3 className="font-sans text-base font-bold">{s.title}</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[0.95rem]">{s.items.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
          ))}
        </div>
      </StepCard>
      <StepCard n={5} title="Virtual Office and onboarding" state={st === "affiliated" ? "current" : "locked"}>
        {st === "affiliated" && <a href={`/api/virtual-office?t=${encodeURIComponent(token)}`} className="btn btn-red">Open my Virtual Office</a>}
      </StepCard>

      {integratedBillingEnabled() && st==="affiliated" && <StepCard n={6} title="Authorize the $59 monthly platform fee" state="current"><MonthlyPaymentForm t={token} returned={returned} testOnly={integratedBillingMode()!=="live"}/></StepCard>}

      {st !== "approved" && (
        <div className="card p-5 md:p-6">
          <h2 className="font-sans text-lg font-bold">Your documents</h2>
          <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">{docs.map((d) => <li key={d.slug}><a href={d.url} target="_blank" rel="noopener" className="text-[0.95rem] font-semibold underline">{d.title}</a></li>)}</ul>
        </div>
      )}
    </FlowShell>
  );
}
