import { connection } from "next/server";
import { site } from "@/config/site";

/**
 * IndexNow: tells Bing (which also feeds ChatGPT search and Copilot), Yandex, Seznam and Naver which URLs
 * CHANGED. Key file: /public/5f17b520fad19965105c031d56e535ed.txt
 *
 * No batch mode. Bing Webmaster flags sites that resubmit their whole sitemap in one big batch ("Avoid
 * IndexNow Batch Mode"): it adds crawl load and slows indexing. So:
 *  - The daily cron (vercel.json) submits only sitemap.xml pages whose <lastmod> is today or yesterday,
 *    i.e. pages changed in the latest deploy. Usually that is zero to a few dozen URLs, often none.
 *  - MLS listing pages are NOT pushed: there is no reliable change date for them, and pushing ~1,000 of
 *    them a day made Bing hammer the old MLS app until its data API hit its request limit. Bing and
 *    Google find them through sitemap-listings.xml at their own pace.
 *  - POST {"urls": [...]} (with the CRON_SECRET bearer token) submits specific changed URLs on demand.
 */
const KEY = "5f17b520fad19965105c031d56e535ed";
const MAX_PER_RUN = 100;

async function submit(urls: string[]) {
  const host = new URL(site.url).host;
  const list = [...new Set(urls)].filter((u) => new URL(u).host === host).slice(0, MAX_PER_RUN);
  if (!list.length) return { submitted: 0, status: null as number | null, urls: list };
  const r = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: KEY, keyLocation: `${site.url}/${KEY}.txt`, urlList: list }),
  }).catch(() => null);
  return { submitted: list.length, status: r?.status ?? 0, urls: list };
}

function authorized(req: Request) {
  return !process.env.CRON_SECRET || req.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}`;
}

export async function GET(req: Request) {
  await connection(); // always run at request time (never frozen at build)
  if (!authorized(req)) return new Response("Unauthorized", { status: 401 });
  const xml = await fetch(`${site.url}/sitemap.xml`, { cache: "no-store" }).then((r) => r.text()).catch(() => "");
  const since = new Date(Date.now() - 36 * 3600 * 1000).toISOString().slice(0, 10);
  const changed: string[] = [];
  for (const m of xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*(?:<lastmod>([^<]+)<\/lastmod>)?/g)) {
    if (m[2] && m[2].slice(0, 10) >= since) changed.push(m[1]);
  }
  const result = await submit(changed);
  console.log(JSON.stringify({ event: "indexnow", mode: "changed-since", since, submitted: result.submitted, status: result.status }));
  return Response.json({ since, ...result });
}

export async function POST(req: Request) {
  await connection();
  if (!process.env.CRON_SECRET || !authorized(req)) return new Response("Unauthorized", { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { urls?: unknown };
  const urls = Array.isArray(body.urls) ? body.urls.filter((u): u is string => typeof u === "string" && u.startsWith(site.url)) : [];
  const result = await submit(urls);
  console.log(JSON.stringify({ event: "indexnow", mode: "manual", submitted: result.submitted, status: result.status }));
  return Response.json(result);
}
