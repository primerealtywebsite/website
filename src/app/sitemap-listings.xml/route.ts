import { connection } from "next/server";
import { site } from "@/config/site";
import { oldAppFetch } from "@/lib/old-app";
import { MAX_PAGES, parseListingPage, validatedCatalogue, freshFeed, type ListingPage } from "@/lib/listing-sitemap";

// Fetch only the pages the upstream actually reports. Reject rate limits, inconsistent pagination,
// overlapping pages and truncated result sets rather than publishing a misleading sitemap.
const BATCH = 4;
const DEADLINE_MS = 35_000;
async function page(n: number, deadline: number): Promise<ListingPage | null> {
  for (let attempt = 0; attempt < 2 && Date.now() < deadline; attempt++) {
    try {
      const r = await oldAppFetch(`/home-search?page=${n}`, { timeoutMs: Math.min(5000, Math.max(100, deadline-Date.now())) });
      if (r.status === 200) {
        const result = parseListingPage(r.body.toString("utf8"), n);
        if (result) return result;
      }
    } catch {}
    if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 500));
  }
  return null;
}
function incomplete() {
  return new Response("Listing sitemap temporarily unavailable. Please retry later.", {
    status: 503,
    headers: { "Cache-Control": "no-store", "Retry-After": "900", "X-Crawl": "partial", "Content-Type": "text/plain; charset=utf-8" },
  });
}
export async function GET() {
  await connection();
  const deadline = Date.now()+DEADLINE_MS;
  const first = await page(1, deadline);
  if (!first || first.last > MAX_PAGES) return incomplete();
  const pages = [first];
  for (let start = 2; start <= first.last; start += BATCH) {
    if (Date.now() >= deadline) return incomplete();
    const batch = await Promise.all(Array.from({length: Math.min(BATCH, first.last-start+1)}, (_,i) => page(start+i, deadline)));
    if (batch.some(p => !p)) return incomplete();
    pages.push(...batch as ListingPage[]);
  }
  const result = validatedCatalogue(pages);
  if (!result) return incomplete();
  const checked = Date.now();
  const status = freshFeed(result.feedTime, checked) ? "complete" : "stale";
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<!-- crawl:${status} -->
<!-- checked:${checked}; feed:${result.feedTime ?? 0} -->
${result.ids.map(id => `<url><loc>${site.url}/property/${id}</loc><changefreq>daily</changefreq><priority>0.7</priority></url>`).join("\n")}
</urlset>`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400", "X-Listing-Count": String(result.ids.length), "X-Crawl": status },
  });
}
