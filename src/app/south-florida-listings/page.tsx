import Link from "next/link";
import { idx } from "@/config/site";
import { pageMeta } from "@/lib/seo";

const matrixSearch = "https://sef.mlsmatrix.com/Matrix/public/IDX.aspx?idx=e3db2185";

export const metadata = pageMeta({
  title: "South Florida MLS Search | Prime 1 Realty",
  description: "Search public South Florida residential and commercial listings through the MIAMI REALTORS® + RWorld Matrix IDX.",
  path: "/south-florida-listings",
});

export default function Page() {
  return (
    <section className="container-x py-10 md:py-14">
      <h1 className="text-4xl md:text-5xl">South Florida MLS Search</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        Search homes for sale, rentals, land and commercial properties through the
        MIAMI REALTORS® + RWorld Matrix IDX.
      </p>
      <div className="my-6 flex flex-wrap gap-3">
        <Link href="/property-inquiry" className="btn btn-red">Ask Prime 1 about a property</Link>
        <a href={idx.search} className="btn btn-ghost">Search Stellar MLS</a>
        <a href={matrixSearch} target="_blank" rel="noopener" className="btn btn-ghost">
          Open full-screen MLS search
        </a>
      </div>
      <iframe
        src={matrixSearch}
        title="South Florida property search in Matrix MLS"
        className="h-[780px] w-full rounded-lg border border-line md:h-[900px]"
      />
    </section>
  );
}
