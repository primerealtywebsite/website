import { Suspense } from "react";
import { pageMeta } from "@/lib/seo";
import { PropertyInquiryForm } from "./PropertyInquiryForm";

export const metadata = pageMeta({
  title: "Property Inquiry | Prime 1 Realty",
  description: "Request a purchase or leasing consultation for a specific property.",
  path: "/property-inquiry",
});

export default function Page() {
  return (
    <section className="container-x max-w-3xl py-12 md:py-16">
      <h1 className="text-4xl md:text-5xl">Ask about a property</h1>
      <p className="mt-3 text-lg text-muted">Send the property address or MLS number. Our broker reviews each inquiry before confirming whether Prime 1 can assist.</p>
      <Suspense fallback={<p className="mt-6">Loading inquiry form…</p>}>
        <PropertyInquiryForm />
      </Suspense>
    </section>
  );
}
