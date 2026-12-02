import "server-only";
import { site } from "@/config/site";

/**
 * Titles and descriptions for the old MLS app's search pages (/home-search, /search, paginated and filtered).
 * The old template gives every one of them the same 14-character title "Prime 1 Realty" and the same
 * description, which Bing and Google flag as duplicate and too-short titles. Each page gets its own:
 *  - /home-search (no query): the main search page (indexable).
 *  - /home-search?page=N: "page N" titles, self-canonical (indexable, so crawlers reach every listing).
 *  - any filtered search: a title from its filters, `noindex, follow` and canonical to /home-search,
 *    because filter combinations are endless near-duplicates.
 */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const TYPE: Record<string, string> = {
  Residential: "Homes",
  Land: "Land & Lots",
  "Commercial Sale": "Commercial Property",
  Industrial: "Industrial Property",
  Lease: "Rentals & Leases",
  Agricultural: "Agricultural Land",
};

export type IdxPageSeo = { title: string; description: string; canonical: string; noindex: boolean };

export function idxPageSeo(path: string, search: URLSearchParams): IdxPageSeo | null {
  if (path !== "/home-search" && path !== "/search") return null;
  const q = (k: string) => (search.get(k) ?? "").trim();
  const page = Math.max(1, Number.parseInt(q("page") || "1", 10) || 1);
  const filters = [...search.keys()].filter((k) => k !== "page" && !k.startsWith("utm_") && !["gclid", "fbclid", "_token"].includes(k) && q(k));

  if (!filters.length) {
    if (page === 1) {
      return {
        title: "Florida Homes for Sale | Search MLS Listings | Prime 1 Realty",
        description: "Search homes for sale and rent listed on Stellar MLS. Prime 1 Realty is a licensed Florida real estate brokerage serving clients throughout Florida.",
        canonical: `${site.url}/home-search`,
        noindex: false,
      };
    }
    return {
      title: `Florida Homes for Sale, Page ${page} | MLS Search | Prime 1 Realty`,
      description: `Page ${page} of Florida homes, land and commercial property for sale and rent on Stellar MLS. Search with Prime 1 Realty, a licensed Florida brokerage. Call (813) 295-8215.`,
      canonical: `${site.url}/home-search?page=${page}`,
      noindex: false,
    };
  }

  const what = TYPE[q("propertyType")] ?? "Homes";
  const forRent = q("propertyType") === "Lease";
  const city = q("city");
  const specs = [q("bedrooms") && `${q("bedrooms")}+ Beds`, q("bathCount") && `${q("bathCount")}+ Baths`, q("minListPrice") && `from $${Number(q("minListPrice").replace(/\D/g, "")).toLocaleString("en-US")}`]
    .filter(Boolean)
    .join(", ");
  const where = city ? `${city}, FL` : "Florida";
  const head = `${what}${forRent ? "" : " for Sale"} in ${where}${specs ? `, ${specs}` : ""}`;
  const title = `${head}${page > 1 ? `, Page ${page}` : ""} | Prime 1 Realty`;
  return {
    title,
    description: `${head}${page > 1 ? ` (page ${page})` : ""}: current Stellar MLS listings with photos, prices and details. Tour any of them with Prime 1 Realty, a licensed Florida brokerage: (813) 295-8215.`,
    canonical: `${site.url}/home-search`,
    noindex: true,
  };
}

/** Writes the SEO tags into an old-app HTML page (replacing the template's generic ones). */
export function applyIdxSeo(html: string, seo: IdxPageSeo): string {
  const t = esc(seo.title);
  const d = esc(seo.description);
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${t}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/i, `<meta name="description" content="${d}">`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${t}">`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${d}">`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${t}">`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${d}">`)
    .replace(/<meta property="og:url" content="[^"]*"/i, `<meta property="og:url" content="${esc(seo.canonical)}"`)
    .replace(/<meta name="robots" content="[^"]*"\s*\/?>/gi, "")
    // Branded 1200x630 share image instead of the old template's.
    .replace(/<meta property="og:image" content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${site.url}/og/home-search.jpg">`)
    .replace(/<meta property="og:image:(width|height|alt)" content="[^"]*"\s*\/?>/gi, "")
    .replace(/<meta name="twitter:image" content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${site.url}/og/home-search.jpg">`);
  if (!/<meta property="og:image"/i.test(out)) out = out.replace(/<\/head>/i, `<meta property="og:image" content="${site.url}/og/home-search.jpg"></head>`);
  out = out.replace(/<meta property="og:image" content="([^"]*)">/i, `<meta property="og:image" content="$1"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`);
  if (!/<meta name="description"/i.test(out)) out = out.replace(/<\/title>/i, `</title><meta name="description" content="${d}">`);
  out = /<link rel="canonical"/i.test(out)
    ? out.replace(/<link rel="canonical" href="[^"]*"/i, `<link rel="canonical" href="${esc(seo.canonical)}"`)
    : out.replace(/<\/head>/i, `<link rel="canonical" href="${esc(seo.canonical)}"></head>`);
  if (seo.noindex) out = out.replace(/<\/head>/i, `<meta name="robots" content="noindex, follow"></head>`);
  return out;
}
