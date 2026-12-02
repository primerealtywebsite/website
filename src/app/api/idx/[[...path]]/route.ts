import { oldAppFetch, OLD_HOST as ORIGIN_HOST } from "@/lib/old-app";
import { optimizeListingHtml } from "@/lib/listing-seo";
import { site } from "@/config/site";
import { applyChrome, getChrome } from "@/lib/site-chrome";
import { applyIdxSeo, idxPageSeo } from "@/lib/idx-seo";

/**
 * MLS home search (old Laravel app) proxy. Every URL this site doesn't own (/home-search, /search,
 * /property/*, /site_assets/*, /enquiry ...) is rewritten here by next.config.ts and fetched from the
 * old GoDaddy server. We connect to its IP directly (OLD_SERVER_IP) but send SNI + Host
 * "prime1realty.net", the vhost that serves the app with a valid certificate. That keeps search working
 * even after prime1realty.net's DNS points to this site.
 */

const HOP = new Set(["connection", "keep-alive", "transfer-encoding", "upgrade", "proxy-connection", "te", "trailer", "host", "content-length", "content-encoding"]);

async function proxy(req: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  const inUrl = new URL(req.url);
  const target = `/${path.map(encodeURIComponent).join("/")}${inUrl.search}`;

  const headers: Record<string, string> = {};
  req.headers.forEach((v, k) => {
    if (!HOP.has(k) && !k.startsWith("x-vercel") && !k.startsWith("x-forwarded") && k !== "accept-encoding") headers[k] = v;
  });
  headers.host = ORIGIN_HOST;
  headers["accept-encoding"] = "identity";
  if (headers.referer) headers.referer = headers.referer.replace(/^https?:\/\/(www\.)?prime1realty\.net/i, `https://${ORIGIN_HOST}`);
  if (headers.origin) headers.origin = `https://${ORIGIN_HOST}`;
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : Buffer.from(await req.arrayBuffer());
  if (body) headers["content-length"] = String(body.length);

  const res = await oldAppFetch(target, { method: req.method, headers, body }).catch((e) => {
    console.error("[idx] proxy error", target, e instanceof Error ? e.message : e);
    return null;
  });
  if (!res) return new Response("Home search is temporarily unavailable. Please call (813) 295-8215.", { status: 502 });

  const isGet = req.method === "GET" || req.method === "HEAD";
  const pathStr = `/${path.join("/")}`;
  const isListing = /^\/property\/[a-f0-9]{32}$/i.test(pathStr);
  const bodyText = res.status >= 400 ? res.body.toString("utf8").slice(0, 4000) : "";

  // The old app's MLS data API has a request limit. When it is reached, live listings answer 404 or 500
  // ("You have reached your request limit"). Those are TEMPORARY: answer 503 + Retry-After so Google and
  // Bing keep the page indexed and come back later, instead of dropping live listings (as a 404/410 would).
  const rateLimited = /request limit|"code":\s*429|too many requests/i.test(bodyText) || res.status === 429;
  let gone = false;
  if (isGet && isListing && (res.status === 404 || res.status === 410) && !rateLimited) {
    // Only call it Gone when the listing is no longer in the active home search (sitemap-listings is
    // built from it and cached for an hour). Unknown (sitemap unavailable) stays a plain 404.
    const id = path[1];
    const active = await fetch(`${site.url}/sitemap-listings.xml`, { signal: AbortSignal.timeout(8000) })
      .then((r) => (r.ok ? r.text() : null))
      .catch(() => null);
    // Still in the active search: the 404 is a temporary failure of the old app, not a removed listing.
    if (active?.includes(`/property/${id}<`)) return unavailable(req, "listing");
    // Only a COMPLETE crawl of the search proves the listing is gone; a partial one stays a plain 404.
    gone = !!active && active.includes("<!-- crawl:complete -->") && (active.match(/<url>/g)?.length ?? 0) > 100;
  }
  if (isGet && (rateLimited || res.status >= 500) && (isListing || pathStr === "/home-search" || pathStr === "/search")) return unavailable(req, isListing ? "listing" : "search");

  // Listings that left the MLS (sold, expired, withdrawn): 410 Gone so search engines drop them quickly, with a
  // noindex page that sends the visitor back to the home search instead of a bare "Not Found".
  if (isGet && isListing && (res.status === 404 || res.status === 410)) {
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Listing no longer available | Prime 1 Realty</title><style>body{font-family:system-ui,sans-serif;max-width:560px;margin:12vh auto;padding:0 24px;color:#111;line-height:1.5}a.b{display:inline-block;margin:8px 8px 0 0;padding:12px 18px;border-radius:8px;background:#d90a0a;color:#fff;text-decoration:none;font-weight:700}a.g{background:#111}</style></head><body><h1>This listing is no longer available</h1><p>The home may have sold or been taken off the market. Search current Florida listings or tell us what you are looking for, and a licensed Prime 1 agent will send matching homes.</p><a class="b" href="/home-search">Search homes for sale</a><a class="b g" href="/residential#start">Get matched with homes</a><p style="margin-top:24px">Or call <a href="${site.phone.href}">${site.phone.display}</a>.</p></body></html>`;
    return new Response(req.method === "HEAD" ? null : html, { status: gone ? 410 : 404, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex", "cache-control": "public, s-maxage=3600" } });
  }

  const out = new Headers();
  for (const [k, v] of Object.entries(res.headers)) {
    if (v == null || HOP.has(k)) continue;
    if (k === "location") {
      out.set(k, String(v).replace(/^https?:\/\/(www\.)?prime1realty\.net/i, ""));
      continue;
    }
    if (k === "set-cookie") {
      (Array.isArray(v) ? v : [v]).forEach((c) => out.append("set-cookie", c.replace(/;\s*domain=[^;]+/i, "")));
      continue;
    }
    out.set(k, Array.isArray(v) ? v.join(", ") : String(v));
  }
  let payload: BodyInit = new Uint8Array(res.body);
  // MLS listing pages: unique title/description/image, H1 and RealEstateListing schema (see lib/listing-seo).
  if (req.method === "GET" && res.status === 200 && /^\/property\/[^/]+$/.test(`/${path.join("/")}`) && String(res.headers["content-type"] ?? "").includes("text/html")) {
    try {
      payload = optimizeListingHtml(res.body.toString("utf8"), `${site.url}/${path.join("/")}`);
    } catch (e) {
      console.error("[idx] listing seo error", e);
    }
  }
  // Search pages (main, paginated, filtered): a unique title/description/canonical instead of the template's
  // generic "Prime 1 Realty" on every page (lib/idx-seo). The main page also gets SearchResultsPage schema and an H1.
  const searchSeo = req.method === "GET" && res.status === 200 && String(res.headers["content-type"] ?? "").includes("text/html") ? idxPageSeo(pathStr, inUrl.searchParams) : null;
  if (searchSeo) {
    let html = applyIdxSeo(typeof payload === "string" ? payload : res.body.toString("utf8"), searchSeo);
    if (!searchSeo.noindex) {
      const ld = { "@context": "https://schema.org", "@type": "SearchResultsPage", name: searchSeo.title, description: searchSeo.description, url: searchSeo.canonical, provider: { "@id": `${site.url}/#organization` } };
      html = html.replace(/<\/head>/i, `<script type="application/ld+json">${JSON.stringify(ld)}</script></head>`);
    }
    // The old template has no H1; make its page heading the H1.
    payload = html.replace(/<h2>Real Estate & Homes For Sale<\/h2>/, "<h1 style=\"font-size:inherit;margin:inherit\">Florida Real Estate & Homes For Sale</h1>");
  }
  // Old MLS app navigation: point its links at the current site (one Join path, Virtual Office login, no dead team page).
  if (req.method === "GET" && res.status === 200 && String(res.headers["content-type"] ?? "").includes("text/html")) {
    const html = typeof payload === "string" ? payload : res.body.toString("utf8");
    payload = html
      // Commented-out blocks of the old template still carry a former phone/WhatsApp number and demo video:
      // strip HTML comments (not conditional comments) so no legacy contact details remain in the page source.
      .replace(/<!--(?!\[if)[\s\S]*?-->/g, "")
      .replace(/href="https:\/\/app\.prime1realty\.net\/?"/g, 'href="/virtual-office"')
      .replace(/href="https:\/\/join\.prime1realty\.net\/?"/g, 'href="/join"')
      .replace(/href="(?:https:\/\/(?:www\.)?prime1realty\.net)?\/careers"/g, 'href="/join"')
      .replace(/href="(?:https:\/\/(?:www\.)?prime1realty\.net)?\/commercialteam"/g, 'href="/team"')
      // Old template script errors: Mmenu is started on pages that have no #menu element, and the chart
      // script loads without its ApexCharts library (and the pages have no charts).
      .replace(/const menu = new Mmenu\( "#menu" \);/g, 'if (!document.querySelector("#menu")) return; const menu = new Mmenu( "#menu" );')
      .replace(/(<script src="[^"]*\/area-chart\.js"[^>]*>\s*<\/script>)/g, (m) => (/<script[^>]+apexcharts/i.test(html) ? m : ""))
      // reCAPTCHA hook for a #contact-form that only some old pages have (home search has none).
      .replace(/document\.getElementById\('contact-form'\)\.addEventListener\(/g, "document.getElementById('contact-form')?.addEventListener(")
      // MLS attribution: every listing comes from Stellar MLS (verified 26 Nov 2026), but the search page still
      // carried the old realMLS (Northeast Florida MLS) disclaimer with a blank brokerage name. Use Stellar's.
      .replace(
        /<p><strong>The data relating to real estate for sale on this website comes in part from the Internet Data Exchange program of Northeast Florida Multiple Listing Service[\s\S]*?<\/p>\s*<p><b>Real estate listings held by brokerage firms other than[\s\S]*?<\/p>/g,
        `<p><strong>The data relating to real estate for sale on this website comes in part from the Internet Data Exchange Program of Stellar MLS.</strong> Information provided is for consumer's personal, non-commercial use and may not be used for any other purpose other than to identify prospective properties consumers may be interested in purchasing. Listings held by brokerage firms other than Prime 1 Realty include the name of the listing brokerage. Listing information is deemed reliable but not guaranteed. All information should be independently verified. Search results are limited to properties listed in Stellar MLS and may not include every property available in Florida; Prime 1 Realty's brokerage services are available throughout the state.</p><p>©${new Date().getFullYear()} Stellar MLS. All rights reserved.</p>`,
      )
      // maps.js (defer) ran before the async Maps API had loaded ("google is not defined"): defer both, in order.
      .replace(/<script async src="(https:\/\/maps\.googleapis\.com\/maps\/api\/js\?[^"]*)"\s*>/g, '<script defer src="$1">');
  }
  // Microsoft Clarity on every proxied HTML page too (home search, listings), same project as the main site.
  if (req.method === "GET" && res.status === 200 && site.clarityId && String(res.headers["content-type"] ?? "").includes("text/html")) {
    const html = typeof payload === "string" ? payload : res.body.toString("utf8");
    if (!html.includes("clarity.ms/tag")) {
      const tag = `<script>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${site.clarityId}");</script>`;
      payload = html.replace(/<\/head>/i, `${tag}</head>`);
    }
  }
  // Google Ads tag on proxied pages too (the old template only loads GA4): ad visitors who land on or browse
  // listings still record website calls (forwarding number swap) and listing-inquiry leads.
  if (req.method === "GET" && res.status === 200 && String(res.headers["content-type"] ?? "").includes("text/html")) {
    const html = typeof payload === "string" ? payload : res.body.toString("utf8");
    const { id, labels } = site.googleAds;
    if (id && !html.includes(`gtag/js?id=${id}`)) {
      const tag = `<script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script><script>window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config','${id}',{allow_enhanced_conversions:true});${labels.phone ? `gtag('config','${id}/${labels.phone}',{phone_conversion_number:'${site.phone.display}'});` : ""}window.__p1Ads={id:'${id}',lead:'${labels.lead}'};</script>`;
      payload = html.replace(/<\/head>/i, `${tag}</head>`);
    }
  }
  // Same header, footer and mobile action bar as the rest of the site (the old template's menu was different).
  if (req.method === "GET" && res.status === 200 && String(res.headers["content-type"] ?? "").includes("text/html")) {
    const chrome = await getChrome(inUrl.origin);
    if (chrome) {
      const html = typeof payload === "string" ? payload : res.body.toString("utf8");
      try {
        payload = applyChrome(html, chrome);
      } catch (e) {
        console.error("[idx] chrome error", e);
      }
    }
  }
  return new Response(req.method === "HEAD" || res.status === 204 || res.status === 304 ? null : payload, { status: res.status, headers: out });
}

/** Temporary outage of the old MLS app (usually its data API's request limit): 503 + Retry-After, never indexed. */
function unavailable(req: Request, what: "listing" | "search") {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${what === "listing" ? "Listing" : "Home search"} temporarily unavailable | Prime 1 Realty</title><style>body{font-family:system-ui,sans-serif;max-width:560px;margin:12vh auto;padding:0 24px;color:#111;line-height:1.5}a.b{display:inline-block;margin:8px 8px 0 0;padding:12px 18px;border-radius:8px;background:#d90a0a;color:#fff;text-decoration:none;font-weight:700}a.g{background:#111}</style></head><body><h1>${what === "listing" ? "This listing" : "Home search"} is loading slowly right now</h1><p>The MLS feed is busy. Please try again in a few minutes, or call and a licensed Prime 1 professional will send you the details.</p><a class="b" href="${site.phone.href}">Call ${site.phone.display}</a><a class="b g" href="/residential#start">Get matched with homes</a></body></html>`;
  return new Response(req.method === "HEAD" ? null : html, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "retry-after": "3600", "x-robots-tag": "noindex", "cache-control": "no-store" } });
}

export { proxy as GET, proxy as HEAD, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
