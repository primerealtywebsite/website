"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { getAttribution, newEventId } from "@/lib/meta";
import { buyerFinancingOptions, existingAgreementOptions, propertyInquirySchema } from "@/lib/property-inquiry";

const field = "mt-1 block w-full rounded-lg border border-line bg-white px-3 py-2";

export function PropertyInquiryForm() {
  const search = useSearchParams();
  const [kind, setKind] = useState<"buy" | "rent">(search.get("intent") === "rent" ? "rent" : "buy");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state !== "idle") return;
    setError("");
    const fields = new FormData(event.currentTarget);
    const policyAcknowledged = fields.get("policyAcknowledged") === "on";
    if (!policyAcknowledged) {
      setError("Please acknowledge the brokerage policy before sending your inquiry.");
      return;
    }
    const inquiry = propertyInquirySchema.safeParse({ ...Object.fromEntries(fields), kind });
    if (!inquiry.success) {
      setError("Please complete the property and consultation details.");
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadType: kind,
          propertyInquiry: inquiry.data,
          propertyInquiryPolicyAcknowledged: policyAcknowledged,
          name: fields.get("name"),
          phone: fields.get("phone"),
          email: fields.get("email"),
          company_website: fields.get("company_website"),
          eventId: newEventId(),
          pageUrl: window.location.href,
          utm: getAttribution(),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || "We could not send your inquiry. Please try again.");
      }
      setState("sent");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "We could not send your inquiry. Please try again.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return <p role="status" className="card mt-6 p-6">Your inquiry was sent to the broker for review.</p>;
  }

  return (
    <form className="card mt-6 grid gap-5 p-6 md:p-8" onSubmit={submit}>
      <div className="rounded-lg border border-line bg-paper p-4 text-sm text-muted">
        <h2 className="text-lg font-semibold text-ink">Before you submit</h2>
        <p className="mt-2">NAR and MLS rules require a written agreement before an in-person or live virtual home tour when an MLS participant is working with a residential buyer.</p>
        <p className="mt-2">If Prime 1 accepts your inquiry, we require an exclusive written buyer brokerage agreement for buyers or a written leasing services agreement for tenants before we search, arrange showings, or negotiate on your behalf. We explain applicable leasing verification during the initial consultation.</p>
        <p className="mt-2">Submitting this form requests a review. It does not create a brokerage relationship or book a showing.</p>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input className="mt-1" type="checkbox" name="policyAcknowledged" required />
        <span>I have read and understand these requirements.</span>
      </label>
      <label className="font-semibold">
        What would you like to do?
        <select className={field} value={kind} onChange={(event) => setKind(event.target.value === "rent" ? "rent" : "buy")}>
          <option value="buy">Buy a property</option>
          <option value="rent">Lease a property</option>
        </select>
      </label>
      <label className="font-semibold">
        Property address or MLS number
        <input className={field} name="property" defaultValue={(search.get("property") ?? "").slice(0, 300)} required minLength={3} maxLength={300} />
      </label>
      <div key={kind} className="grid gap-5">
        <label className="font-semibold">
          {kind === "buy" ? "Purchase timing" : "Desired move-in date"}
          <input className={field} name="timing" placeholder={kind === "buy" ? "For example, within 90 days" : "For example, March 1"} required minLength={2} maxLength={100} />
        </label>
        {kind === "buy" ? (
          <>
            <label className="font-semibold">
              Financing readiness
              <select className={field} name="financing" defaultValue="" required>
                <option value="" disabled>Select one</option>
                {buyerFinancingOptions.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label className="font-semibold">
              Have you signed an agreement with another brokerage?
              <select className={field} name="existingAgreement" defaultValue="" required>
                <option value="" disabled>Select one</option>
                {existingAgreementOptions.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
          </>
        ) : (
          <>
            <label className="font-semibold">
              Monthly rent budget
              <input className={field} name="monthlyBudget" required maxLength={80} />
            </label>
          </>
        )}
      </div>
      <label className="font-semibold">Full name<input className={field} name="name" autoComplete="name" required minLength={2} maxLength={120} /></label>
      <label className="font-semibold">Email<input className={field} type="email" name="email" autoComplete="email" required maxLength={160} /></label>
      <label className="font-semibold">Phone<input className={field} type="tel" name="phone" autoComplete="tel" required minLength={7} maxLength={30} /></label>
      <div className="hidden" aria-hidden="true"><input name="company_website" tabIndex={-1} autoComplete="off" /></div>
      <label className="flex items-start gap-2 text-sm text-muted">
        <input className="mt-1" type="checkbox" required />
        <span>Prime 1 may contact me by phone or email about this inquiry. Read our <Link href="/privacy-policy" className="underline">privacy policy</Link>.</span>
      </label>
      {error && <p role="alert" className="text-sm text-red-deep">{error}</p>}
      <button type="submit" className="btn btn-red justify-self-start" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Send inquiry for review"}
      </button>
    </form>
  );
}
