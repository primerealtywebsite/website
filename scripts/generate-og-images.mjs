#!/usr/bin/env node
/**
 * Branded share images (Open Graph / Twitter / search previews), 1200x630 JPEG, one per page.
 * Output: public/og/<key>.jpg and src/lib/og-manifest.json (page path -> image), read by pageMeta().
 *
 *   node scripts/generate-og-images.mjs --fonts <dir with DMSerifDisplay-Regular.ttf, PublicSans-{Regular,SemiBold,Bold}.ttf>
 *
 * Fonts are the site's own (DM Serif Display, Public Sans) in TTF form, from github.com/google/fonts and
 * github.com/uswds/public-sans (OFL). They are only needed to regenerate; the JPEGs are committed.
 * Claims on the images stay factual (licensed brokerage + CAM firm, statewide, phone): no superlatives.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { ImageResponse } from "next/dist/compiled/@vercel/og/index.node.js";

const ROOT = resolve(import.meta.dirname, "..");
const fontsDir = process.argv[process.argv.indexOf("--fonts") + 1];
if (!process.argv.includes("--fonts") || !fontsDir) throw new Error("Pass --fonts <dir>");
const font = (f) => readFileSync(join(fontsDir, f));
const fonts = [
  { name: "Serif", data: font("DMSerifDisplay-Regular.ttf"), weight: 400, style: "normal" },
  { name: "Sans", data: font("PublicSans-Regular.ttf"), weight: 400, style: "normal" },
  { name: "Sans", data: font("PublicSans-SemiBold.ttf"), weight: 600, style: "normal" },
  { name: "Sans", data: font("PublicSans-Bold.ttf"), weight: 700, style: "normal" },
];

const INK = "#121316";
const RED = "#d90a0a";
const W = 1200;
const H = 630;
const PHOTO_W = 640;

const logo = `data:image/png;base64,${readFileSync(join(ROOT, "public/images/brand/prime1-realty-logo.png")).toString("base64")}`;

async function photo(src, position = "attention") {
  const buf = await sharp(join(ROOT, "public", src)).resize(PHOTO_W, H, { fit: "cover", position }).jpeg({ quality: 88 }).toBuffer();
  return `data:image/jpeg;base64,${buf.toString("base64")}`;
}

// Tiny element helper (satori takes React-like objects).
const h = (type, style, ...children) => ({ type, props: { style: { display: "flex", ...style }, children: children.flat().filter((c) => c !== null && c !== false) } });
const img = (src, style) => ({ type: "img", props: { src, style } });

function card({ eyebrow, title, sub, img: photoSrc }) {
  const size = title.length > 46 ? 50 : title.length > 32 ? 56 : 62;
  return h(
    "div",
    { width: W, height: H, background: INK, position: "relative", fontFamily: "Sans" },
    // Photo on the right, fading into the ink panel.
    img(photoSrc, { position: "absolute", right: 0, top: 0, width: PHOTO_W, height: H, objectFit: "cover" }),
    h("div", { position: "absolute", right: PHOTO_W - 260, top: 0, width: 260, height: H, backgroundImage: `linear-gradient(90deg, ${INK} 0%, rgba(18,19,22,0.75) 45%, rgba(18,19,22,0) 100%)` }),
    h("div", { position: "absolute", right: 0, top: 0, width: PHOTO_W, height: H, backgroundImage: "linear-gradient(180deg, rgba(18,19,22,0) 60%, rgba(18,19,22,0.55) 100%)" }),
    // Text panel.
    h(
      "div",
      { position: "absolute", left: 0, top: 0, width: 680, height: H, flexDirection: "column", padding: "52px 0 0 64px" },
      img(logo, { width: 196, height: 92 }),
      h("div", { width: 56, height: 4, background: RED, marginTop: 34 }),
      h("div", { marginTop: 22, fontSize: 19, fontWeight: 700, letterSpacing: 2.5, color: "#ff5a5a", textTransform: "uppercase" }, eyebrow),
      h("div", { marginTop: 12, fontFamily: "Serif", fontSize: size, lineHeight: 1.08, color: "#ffffff", maxWidth: 580 }, title),
      h("div", { marginTop: 18, fontSize: 23, lineHeight: 1.35, color: "#d6d3ce", maxWidth: 560 }, sub),
    ),
    // Footer: contact + credential line.
    h(
      "div",
      { position: "absolute", left: 64, bottom: 40, flexDirection: "column" },
      h("div", { fontSize: 25, fontWeight: 700, color: "#ffffff" }, "(813) 295-8215  ·  prime1realty.net"),
      h("div", { marginTop: 6, fontSize: 16, color: "#a9a6a0", letterSpacing: 0.4 }, "Licensed Florida real estate brokerage & CAM firm · Serving all of Florida"),
    ),
    h("div", { position: "absolute", left: 0, bottom: 0, width: W, height: 8, background: RED }),
  );
}

// ---- Pages -------------------------------------------------------------------------------------------------
const PAGES = [
  { path: "/", key: "home", eyebrow: "Real estate · Property management", title: "Florida real estate & property management", sub: "Buy, sell, rent, commercial, and HOA & condo association management, statewide.", img: "/images/buy/florida-pool-home-at-dusk.jpg" },
  { path: "/property_management", key: "property-management", eyebrow: "Prime 1 Property Management", title: "HOA & condo association management in Florida", sub: "Licensed CAM firm for HOAs, condominium and commercial associations. Request a proposal.", img: "/images/blog/florida-condo-association-marina.jpg" },
  { path: "/commercial_property_management", key: "commercial-property-management", eyebrow: "Commercial property management", title: "Commercial property management in Florida", sub: "Tenant relations, rent collection, vendors, maintenance and budgets for owners.", img: "/images/commercial/white-commercial-building.jpg" },
  { path: "/sell-your-home", key: "sell-your-home", eyebrow: "Sell your home", title: "Sell your Florida home with a licensed broker", sub: "Free property analysis with comparable sales, a pricing range and a marketing plan.", img: "/images/sell/tampa-bay-brick-home-for-sale.jpg" },
  { path: "/home-valuation", key: "home-valuation", eyebrow: "Free home valuation", title: "What's your Florida home worth?", sub: "A value range prepared by a licensed broker from recent nearby sales.", img: "/images/areas/tampa-bay-aerial-homes-with-pools.jpg" },
  { path: "/residential", key: "residential", eyebrow: "Buy a home", title: "Find your Florida home with a buyer's agent", sub: "Search MLS listings and get help with flood, insurance and negotiation.", img: "/images/buy/modern-kitchen-island.jpg" },
  { path: "/home-search", key: "home-search", eyebrow: "Stellar MLS home search", title: "Florida homes for sale & rent", sub: "Search current MLS listings and tour any of them with Prime 1 Realty.", img: "/images/buy/craftsman-home-curb-appeal.jpg" },
  { path: "/rent", key: "rent", eyebrow: "Rentals", title: "Homes & condos for rent in Florida", sub: "Share your area, bedrooms and budget, and an agent helps you find and lease a home.", img: "/images/rent/new-tenant-receiving-keys.jpg" },
  { path: "/commercial", key: "commercial", eyebrow: "Commercial real estate", title: "Florida commercial real estate brokerage", sub: "Acquisitions, dispositions, leasing, tenant and owner's representation.", img: "/images/areas/tampa-downtown-skyline.jpg" },
  { path: "/commercial_properties", key: "commercial-properties", eyebrow: "Commercial listings", title: "Commercial property for sale & lease in Florida", sub: "Office, retail, industrial, multifamily and land.", img: "/images/commercial/office-building-lobby-evening.jpg" },
  { path: "/sales_acquisitions", key: "sales-acquisitions", eyebrow: "Investment sales", title: "Investment property sales & acquisitions", sub: "Criteria, comps, rent roll review, pricing and negotiation in Florida.", img: "/images/rent/apartment-building-balconies.jpg" },
  { path: "/tenant_buyer_representation", key: "tenant-representation", eyebrow: "Tenant representation", title: "Office, retail & industrial space in Florida", sub: "Requirements, search, tours and lease negotiation on your side.", img: "/images/commercial/glass-office-interior.jpg" },
  { path: "/owners-representation", key: "owners-representation", eyebrow: "Owner's representation", title: "Commercial owner's representation in Florida", sub: "Advisory for property owners and investors on due diligence and development.", img: "/images/commercial/office-building-lobby-evening.jpg" },
  { path: "/financing", key: "financing", eyebrow: "Mortgage calculator", title: "Florida mortgage payment calculator", sub: "Estimate your payment with Florida property tax, insurance, PMI and HOA dues.", img: "/images/buy/family-home-with-garage.jpg" },
  { path: "/resident_services", key: "resident-services", eyebrow: "Resident services", title: "Pay rent & request maintenance online", sub: "For residents of Prime 1-managed properties.", img: "/images/rent/modern-apartment-building.jpg" },
  { path: "/get-started", key: "get-started", eyebrow: "Get started", title: "Tell us what you need in Florida real estate", sub: "Selling, buying, leasing or association management: a licensed professional follows up.", img: "/images/buy/bright-living-room-interior.jpg" },
  { path: "/about-us", key: "about-us", eyebrow: "About Prime 1", title: "A Florida real estate & property management organization", sub: "Prime 1 Realty and Prime 1 Property Management, headquartered in Tampa.", img: "/images/areas/tampa-downtown-skyline.jpg" },
  { path: "/team", key: "team", eyebrow: "Leadership & team", title: "The people behind Prime 1", sub: "Broker of Record, licensed community association managers and support staff.", img: "/images/commercial/glass-office-interior.jpg" },
  { path: "/team/antony-oseitutu", key: "team-antony-oseitutu", eyebrow: "Owner · Broker of Record", title: "Antony Oseitutu", sub: "Broker of Record and Designated CAM, Prime 1 Realty & Prime 1 Property Management.", img: "/images/areas/tampa-downtown-skyline.jpg" },
  { path: "/team/jennifer-rivera", key: "team-jennifer-rivera", eyebrow: "Licensed CAM", title: "Jennifer M. Rivera", sub: "Licensed Community Association Manager, Prime 1 Property Management.", img: "/images/blog/florida-condo-association-marina.jpg" },
  { path: "/team/gabrielle-ortiz", key: "team-gabrielle-ortiz", eyebrow: "Operations & transaction support", title: "Gabrielle Ortiz", sub: "Operations and transaction support, Prime 1 Realty & Prime 1 Property Management.", img: "/images/team/gabrielle-ortiz-2026.jpg", pos: "top" },
  { path: "/join", key: "join", eyebrow: "Careers for agents", title: "Join Prime 1 Realty", sub: "For experienced Florida agents: see the splits, cap and fees up front.", img: "/images/commercial/glass-office-interior.jpg" },
  { path: "/employment", key: "employment", eyebrow: "LCAM employment", title: "Community association manager jobs", sub: "Part-time and full-time roles for Florida Licensed CAMs at Prime 1 Property Management.", img: "/images/management/townhome-community-row.jpg" },
  { path: "/lets-connect", key: "lets-connect", eyebrow: "Contact", title: "Talk to Prime 1 Realty", sub: "Call, email or visit our Tampa headquarters. 24/7 live answering for association emergencies.", img: "/images/areas/tampa-downtown-skyline.jpg" },
  { path: "/areas", key: "areas", eyebrow: "Florida market guides", title: "Real estate guides for 20 Florida cities", sub: "Neighborhoods, HOAs, insurance and what to know before you buy or sell.", img: "/images/areas/clearwater-beach-waterfront.jpg" },
  { path: "/blog", key: "blog", eyebrow: "Prime 1 insights", title: "Florida real estate guides & insights", sub: "For buyers, sellers, landlords and association boards.", img: "/images/blog/gulf-coast-beach-homes-aerial.jpg" },
];

// Areas and blog posts: read from the content files (simple field extraction).
function entries(file, fields) {
  const src = readFileSync(join(ROOT, file), "utf8");
  const out = [];
  const re = new RegExp(`slug: "([^"]+)"[\\s\\S]*?(?=slug: "|$)`, "g");
  for (const m of src.matchAll(re)) {
    const o = { slug: m[1] };
    for (const f of fields) o[f] = m[0].match(new RegExp(`\\b${f}: "([^"]+)"`))?.[1];
    out.push(o);
  }
  return out;
}
for (const a of [...entries("src/content/areas.ts", ["name", "image"]), ...entries("src/content/areas-florida.ts", ["name", "image"])]) {
  if (!a.name || !a.image) continue;
  PAGES.push({ path: `/areas/${a.slug}`, key: `areas-${a.slug}`, eyebrow: "Florida market guide", title: `${a.name} real estate & neighborhoods`, sub: `Neighborhoods, HOAs and what to know before buying, selling or renting in ${a.name}.`, img: a.image });
}
for (const p of entries("src/content/blog.ts", ["metaTitle", "image"])) {
  if (!p.metaTitle || !p.image) continue;
  PAGES.push({ path: `/blog/${p.slug}`, key: `blog-${p.slug}`.slice(0, 80), eyebrow: "Prime 1 insights", title: p.metaTitle.replace(/\s*\|\s*Prime 1.*$/, ""), sub: "A guide from Prime 1 Realty & Prime 1 Property Management.", img: p.image });
}

mkdirSync(join(ROOT, "public/og"), { recursive: true });
const manifest = {};
for (const p of PAGES) {
  const el = card({ ...p, img: await photo(p.img, p.pos ?? "attention") });
  const png = Buffer.from(await new ImageResponse(el, { width: W, height: H, fonts }).arrayBuffer());
  const jpg = await sharp(png).jpeg({ quality: 84, progressive: true, mozjpeg: true }).toBuffer();
  writeFileSync(join(ROOT, "public/og", `${p.key}.jpg`), jpg);
  manifest[p.path] = `/og/${p.key}.jpg`;
  console.log(`${p.key}.jpg ${(jpg.length / 1024).toFixed(0)} KB`);
}
writeFileSync(join(ROOT, "src/lib/og-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`${PAGES.length} images`);
