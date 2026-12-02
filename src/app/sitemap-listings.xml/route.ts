import { connection } from "next/server";
import { site } from "@/config/site";
import { oldAppFetch } from "@/lib/old-app";

/**
 * Every active MLS listing page, so Google/Bing (and AI search built on them) discover and refresh
 * them automatically. Crawls the home-search result pages of the old MLS app (12 per page) until a
 * page adds no new listings. Cached at the edge for an hour. No <lastmod>: the old app has no real change date,
 * and stamping every listing "now" on each crawl teaches Bing/Google to ignore our lastmod values.
 * /home-search itself is in sitemap.xml.
 */
const MAX_PAGES = 80;
const BATCH = 8;

/** Listing IDs on one result page, or null when the page failed (retried once). */
async function listingsOnPage(page: number): Promise<string[] | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await oldAppFetch(`/home-search?page=${page}`, { timeoutMs: 20_000 });
      if (r.status === 200) return [...new Set([...r.body.toString("utf8").matchAll(/\/property\/([a-f0-9]{32})/g)].map((m) => m[1]))];
    } catch {}
  }
  return null;
}

export async function GET() {
  await connection(); // always run at request time (never frozen at build)
  const ids = new Set<string>();
  // A failed page must not end the crawl early (that once shrank the sitemap from ~960 to 156 listings):
  // stop only when a whole batch loaded fine and added nothing new.
  let failed = 0;
  for (let start = 1; start <= MAX_PAGES; start += BATCH) {
    const pages = await Promise.all(Array.from({ length: BATCH }, (_, i) => listingsOnPage(start + i)));
    const before = ids.size;
    pages.forEach((p) => (p ? p.forEach((id) => ids.add(id)) : failed++));
    if (ids.size === before && pages.every(Boolean)) break;
  }
  const complete = failed === 0;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<!-- crawl:${complete ? "complete" : "partial"} -->
${[...ids].map((id) => `<url><loc>${site.url}/property/${id}</loc><changefreq>daily</changefreq><priority>0.7</priority></url>`).join("\n")}
</urlset>`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": complete ? "public, s-maxage=3600, stale-while-revalidate=86400" : "public, s-maxage=300", "X-Listing-Count": String(ids.size), "X-Crawl": complete ? "complete" : "partial" },
  });
}
