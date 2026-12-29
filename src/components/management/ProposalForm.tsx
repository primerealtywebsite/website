"use client";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { getCamClickReference, withoutOpenAiClickReferences } from "@/lib/openai-cam-attribution";
import { getAttribution, newEventId, setGoogleUserData, track } from "@/lib/meta";
import { cn } from "@/lib/utils";
import { IconArrow, IconCheck, IconDoc, IconLock } from "@/components/icons";
import { ASSOCIATION_TYPES } from "@/content/management";
import { MANAGEMENT_FEE_FIELD, MANAGEMENT_REQUIREMENT } from "@/content/lead-qualification";

const inputCls = "h-12 w-full rounded-xl border-[1.5px] border-line bg-white px-4 text-base text-ink outline-none placeholder:text-muted/60 focus:border-ink";
const ROLES = ["Board president", "Board member / director", "Treasurer", "Secretary", "Community manager", "Developer / declarant", "Owner (not on the board)", "Commercial property owner / asset manager", "Other"];
/** Requested management services (multi-select). */
const SERVICES = ["Full-service association management", "Commercial property management (tenants, rent collection, CAM reconciliations)", "Financial management and reporting", "Assessment collections", "Vendor and maintenance oversight", "Inspections and Florida compliance (milestone, SIRS)", "Board meeting support", "Covenant enforcement and architectural review", "Developer turnover / new association", "Other"];
const ARRANGEMENTS = ["Self-managed", "Professionally managed (changing companies)", "Developer controlled", "New association", "Other"];
/** Annual operating budget is separate from the proposed monthly management fee. */
export const BUDGETS = ["Under $100,000", "$100,000 to $249,999", "$250,000 to $499,999", "$500,000 to $999,999", "$1,000,000 or more"] as const;

// The server snapshot hides the optional control until the eligible public browser
// landing location can be checked. Never persist the attribution reference in a cookie.
function subscribeCamLanding(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}
function camMeasurementSnapshot() {
  return process.env.NEXT_PUBLIC_OPENAI_CAM_MEASUREMENT === "true" &&
    Boolean(getCamClickReference(window.location.href));
}
const camMeasurementServerSnapshot = () => false;

/** "Request an Association Management Proposal" (homepage + /property_management). */
export function ProposalForm({ variant = "card", id = "start", associationTypes = ASSOCIATION_TYPES }: { variant?: "card" | "plain"; id?: string; associationTypes?: readonly string[] }) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [err, setErr] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const ref = useRef<HTMLFormElement>(null);
  const chatgptMeasurementAvailable = useSyncExternalStore(subscribeCamLanding, camMeasurementSnapshot, camMeasurementServerSnapshot);

  if (state === "done") {
    return (
      <div id={id} className="scroll-mt-24 rounded-[18px] border border-line bg-white p-6 text-ink shadow-[var(--shadow-lift)] sm:p-8">
        <span className="grid size-12 place-items-center rounded-full bg-ok text-white"><IconCheck size={24} /></span>
        <h2 className="mt-4 text-[1.8rem] leading-tight">Proposal request received</h2>
        <p className="mt-2 text-muted">Our management team will review your request, may ask in writing for governing documents, the budget or your RFP, and will follow up, usually within one business day. A confirmation is on its way to your email.</p>
        <p className="mt-4 text-sm text-muted">Community association emergency? Call (813) 295-8215: 24/7 live telephone answering.</p>
      </div>
    );
  }

  return (
    <form
      ref={ref}
      id={id}
      noValidate
      data-no-click-track
      onSubmit={async (e) => {
        e.preventDefault();
        setErr("");
        const fd = new FormData(e.currentTarget);
        const need: [string, string][] = [["associationName", "association or property name"], ["location", "property address"], ["propertyType", "property or association type"], ["units", "number of homes, units or tenant spaces"], ["budget", "annual operating budget"], ["contactName", "name"], ["boardRole", "role"], ["email", "email"], ["phone", "phone"], ["arrangement", "current management arrangement"]];
        for (const [k, l] of need) if (!String(fd.get(k) ?? "").trim()) return setErr(`Please add the ${l}.`);
        const services = fd.getAll("services").map(String);
        if (!services.length) return setErr("Please choose at least one requested management service.");
        fd.set("services", services.join("; "));
        const units = parseInt(String(fd.get("units")).replace(/[^\d]/g, ""), 10);
        if (!units) return setErr("Please enter the number of homes or units as a number.");
        if (file && file.size > 3 * 1024 * 1024) return setErr("The RFP is larger than 3 MB. Attach a smaller file, or email it after submitting.");
        if (file) fd.set("rfp", file);
        const eventId = newEventId();
        fd.set("eventId", eventId);
        // Do not add the opaque OpenAI click ID to the ordinary lead record.
        const landingHref = window.location.href;
        fd.set("pageUrl", withoutOpenAiClickReferences(landingHref));
        const clickRef = getCamClickReference(landingHref);
        if (chatgptMeasurementAvailable && fd.get("chatgptMeasurementConsent") === "yes" && clickRef) {
          fd.set("chatgptClickReference", clickRef);
        } else {
          fd.delete("chatgptMeasurementConsent");
          fd.delete("chatgptClickReference");
        }
        fd.set("utm", JSON.stringify(getAttribution()));
        setState("sending");
        const r = await fetch("/api/proposal", { method: "POST", body: fd }).catch(() => null);
        const j = r ? await r.json().catch(() => ({})) : {};
        if (!r?.ok || !j.ok) {
          setState("idle");
          return setErr(j.error || "We couldn't send that. Please call (813) 295-8215.");
        }
        const contactName = String(fd.get("contactName") ?? "").trim();
        setGoogleUserData({ email: String(fd.get("email") ?? "").trim() || undefined, phone: String(fd.get("phone") ?? ""), firstName: contactName.split(" ")[0], lastName: contactName.split(" ").slice(1).join(" ") });
        track("Lead", { lead_type: "management", content_category: "association_proposal" }, { eventId, server: false });
        setState("done");
      }}
      className={cn("relative scroll-mt-24 text-ink", variant === "card" && "rounded-[18px] border border-line bg-white p-5 shadow-[var(--shadow-lift)] sm:p-7")}
    >
      <h2 className="font-display text-[1.6rem] leading-tight sm:text-[1.8rem]">Request a Management Proposal</h2>
      <p className="mt-1.5 text-[0.95rem] text-muted">Homeowners, condominium and commercial property owners&apos; associations and commercial properties throughout Florida.</p>
      <p className="mt-2 text-sm font-semibold">{MANAGEMENT_REQUIREMENT}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <F label="Association or property name" id="p-name" className="sm:col-span-2"><input id="p-name" name="associationName" className={inputCls} /></F>
        <F label="Property address" id="p-loc" className="sm:col-span-2"><input id="p-loc" name="location" autoComplete="street-address" placeholder="Street, city, ZIP" className={inputCls} /></F>
        <F label="Property or association type" id="p-type">
          <select id="p-type" name="propertyType" className={inputCls} defaultValue=""><option value="">Choose…</option>{associationTypes.map((t) => <option key={t}>{t}</option>)}</select>
        </F>
        <F label="Homes, units or tenant spaces" id="p-units"><input id="p-units" name="units" inputMode="numeric" placeholder="e.g. 120" className={inputCls} /></F>
        <F label="Annual operating budget" id="p-budget">
          <select id="p-budget" name="budget" className={inputCls} defaultValue=""><option value="">Choose…</option>{BUDGETS.map((t) => <option key={t}>{t}</option>)}</select>
        </F>
        <F label={MANAGEMENT_FEE_FIELD} id="p-fee" optional><input id="p-fee" name="monthlyManagementFee" maxLength={120} placeholder="If known" className={inputCls} /></F>
        <F label="Anticipated transition date" id="p-date" optional><input id="p-date" name="transitionDate" type="date" className={inputCls} /></F>
        <F label="Your name" id="p-contact"><input id="p-contact" name="contactName" autoComplete="name" className={inputCls} /></F>
        <F label="Your role (board position or owner)" id="p-role">
          <select id="p-role" name="boardRole" className={inputCls} defaultValue=""><option value="">Choose…</option>{ROLES.map((t) => <option key={t}>{t}</option>)}</select>
        </F>
        <F label="Email" id="p-email"><input id="p-email" name="email" type="email" autoComplete="email" className={inputCls} /></F>
        <F label="Phone" id="p-phone"><input id="p-phone" name="phone" type="tel" autoComplete="tel" className={inputCls} /></F>
        <F label="Current management arrangement" id="p-arr">
          <select id="p-arr" name="arrangement" className={inputCls} defaultValue=""><option value="">Choose…</option>{ARRANGEMENTS.map((t) => <option key={t}>{t}</option>)}</select>
        </F>
        <F label="Proposal response deadline" id="p-deadline" optional><input id="p-deadline" name="proposalDeadline" type="date" className={inputCls} /></F>
        <F label="Current contract renewal date" id="p-renew" optional><input id="p-renew" name="renewalDate" type="date" className={inputCls} /></F>
        <F label="Onsite staffing needed" id="p-staff" optional>
          <select id="p-staff" name="onSite" className={inputCls} defaultValue="">
            <option value="">Choose…</option><option>Full time</option><option>Part time</option><option>Offsite</option><option>To be determined</option>
          </select>
        </F>
        <F label="Current management company" id="p-cur" optional><input id="p-cur" name="currentManagement" placeholder="If professionally managed" className={inputCls} /></F>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1 block text-sm font-semibold">Requested management services</legend>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {SERVICES.map((t) => (
              <label key={t} className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border-[1.5px] border-line bg-white px-3 py-2 text-sm has-[:checked]:border-ink has-[:checked]:bg-paper">
                <input type="checkbox" name="services" value={t} className="size-4 shrink-0 accent-[var(--color-red)]" /> {t}
              </label>
            ))}
          </div>
        </fieldset>
        <F label="RFP or supporting documents" id="p-rfp" optional>
          <label htmlFor="p-rfp" className={cn(inputCls, "flex cursor-pointer items-center gap-2 truncate text-sm")}>
            <IconDoc size={18} className="shrink-0 text-red" /> {file ? file.name : "Attach PDF, Word or Excel (max 3 MB)"}
          </label>
          <input id="p-rfp" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </F>
        <F label="Anything else the board wants us to know?" id="p-msg" optional><textarea id="p-msg" name="message" rows={2} className={cn(inputCls, "h-auto py-3")} /></F>
        <input tabIndex={-1} aria-hidden autoComplete="off" name="company_website" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
      </div>
      {chatgptMeasurementAvailable && (
        <label className="mt-4 flex items-start gap-2 text-sm text-muted">
          <input type="checkbox" name="chatgptMeasurementConsent" value="yes" className="mt-0.5 size-4 shrink-0" />
          <span>Allow optional ChatGPT advertising measurement. We will send only a successful request confirmation and an advertising reference, not your contact details or proposal information. See our <a href="/privacy-policy" className="underline">Privacy Policy</a>.</span>
        </label>
      )}
      {err && <p role="alert" className="mt-3 rounded-lg bg-red-soft px-3 py-2 text-sm font-semibold text-red-deep">{err}</p>}
      <button disabled={state === "sending"} className="btn btn-red mt-5 w-full text-base disabled:opacity-70">{state === "sending" ? "Sending…" : "Request a proposal"} {state !== "sending" && <IconArrow size={18} />}</button>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-muted"><IconLock size={14} className="shrink-0" /> Used only to prepare your proposal, never shared. We reply, usually within one business day.</p>
      <p className="mt-1 text-center text-xs text-muted">Association emergency? Call (813) 295-8215, answered 24/7.</p>
    </form>
  );
}

function F({ label, id, optional, className, children }: { label: string; id: string; optional?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label} {optional && <span className="font-normal text-muted">(optional)</span>}</label>
      {children}
    </div>
  );
}
