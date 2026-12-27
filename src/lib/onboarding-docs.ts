import "server-only";
import { createDecipheriv, createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import legacyCiphertext from "@/lib/recruiting/legacy-packet-ciphertext.json";
import type { AgentToken } from "@/lib/recruiting/token";

/**
 * Agent documents. The PDFs live in /private/onboarding (NOT /public), so they are never crawlable.
 *
 * REVIEW documents are open to prospects BEFORE they apply. They contain nothing the broker has signed:
 * the agreement is an unsigned, watermarked review copy (DocuSign signature and initials removed).
 *
 * PACKET documents are released only with an approved (or later) applicant link. The packet includes
 * the Independent Contractor Agreement as already executed by the broker, so it must never reach a
 * pending or declined applicant.
 *
 * Never replace the legacy packet or a released version. Register a new immutable directory
 * after broker approval; future approval tokens pin that version.
 */
/** Legacy paths remain frozen for links issued before document versioning. Each future
 * release is explicitly registered in the source, with its own encrypted directory. */
export const LEGACY_PACKET_VERSION = "legacy-2026-12";
export const R3_PACKET_VERSION = "2026.12.27-R3";
// A new release is registered but not active until the broker-authorized environment switch is set.
export const ACTIVE_PACKET_VERSION: string = process.env.PRIME1_DOCUMENT_RELEASE === R3_PACKET_VERSION ? R3_PACKET_VERSION : LEGACY_PACKET_VERSION;
// Separate the operational resource release from the immutable signature packet.
export const ACTIVE_RESOURCE_VERSION: string = ACTIVE_PACKET_VERSION;
const RELEASED_PACKET_VERSIONS = new Set<string>([LEGACY_PACKET_VERSION, R3_PACKET_VERSION]);
export function packetVersionFor(token: Pick<AgentToken, "packetVersion" | "sig">) {
  const version = token.packetVersion ?? LEGACY_PACKET_VERSION;
  if (!RELEASED_PACKET_VERSIONS.has(version) || (token.sig?.packetVersion && token.sig.packetVersion !== version)) return null;
  return version;
}
export function versionedFile(file: string, version: string) {
  if (!RELEASED_PACKET_VERSIONS.has(version)) throw new Error("Unregistered document version");
  return version === LEGACY_PACKET_VERSION ? file : `versions/${version}/${file}`;
}
export const documentHash = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
export const REVIEW_DOCS = [
  { slug: "review-independent-contractor-agreement", file: "review/independent-contractor-agreement-review.pdf", title: "Independent Contractor Agreement (review copy)" },
  { slug: "review-onboarding-checklist", file: "review/onboarding-checklist.pdf", title: "Agent Onboarding Checklist" },
] as const;

/**
 * Agent Handbook review and signing: OPEN (the user approved the current handbook on 4 Dec 2026). Its fee page
 * lists $200 onboarding, $70/month and an exit recovery fee, unlike the $149/$59 offer. Set HANDBOOK_REVIEW_READY=0
 * to close review and signing again.
 */
export const packetReleasePending = () => ACTIVE_PACKET_VERSION === LEGACY_PACKET_VERSION;
export const handbookReviewReady = () => !packetReleasePending() && process.env.HANDBOOK_REVIEW_READY !== "0" && docsAvailable();

/** Signing opens in production only once the corrected handbook is in place (tests and previews are not blocked). */
export const signingOpen = () => !packetReleasePending() && (handbookReviewReady() || process.env.VERCEL_ENV !== "production");
// The replacement pipeline will not accept new signatures against the identified legacy packet.
export const correctedSigningOpen = () => ACTIVE_PACKET_VERSION !== LEGACY_PACKET_VERSION && signingOpen();

export const PACKET_DOCS = [
  { slug: "independent-contractor-agreement", title: "Independent Contractor Agreement (broker-executed)", sign: true },
  { slug: "independent-contractor-handbook", title: "Independent Contractor Policies & Procedures Handbook", sign: true },
  { slug: "onboarding-checklist", title: "Agent Onboarding Checklist", sign: false },
  { slug: "brokerage-procedures-support", title: "Brokerage Procedures & Support", sign: false },
  { slug: "agent-training-resources", title: "Agent Training & Resources", sign: false },
  { slug: "transaction-submission-workflow", title: "Under-Contract Transaction Submission Workflow", sign: false },
  { slug: "title-closing-companies", title: "Title & Closing Companies", sign: false },
  { slug: "mortgage-financing", title: "Mortgage & Financing Partners", sign: false },
  { slug: "legal-resources", title: "Legal Resources", sign: false },
  { slug: "property-service-vendors", title: "Property & Service Vendors", sign: false },
] as const;

export type ReviewSlug = (typeof REVIEW_DOCS)[number]["slug"];
export type PacketSlug = (typeof PACKET_DOCS)[number]["slug"];

const DIR = path.join(process.cwd(), "private", "onboarding");

export const isReviewSlug = (s: string | null): s is ReviewSlug => !!s && REVIEW_DOCS.some((d) => d.slug === s);
export const isPacketSlug = (s: string | null): s is PacketSlug => !!s && PACKET_DOCS.some((d) => d.slug === s);

export function reviewDocs() {
  if (packetReleasePending()) return [];
  const docs: { slug: string; title: string; url: string }[] = REVIEW_DOCS.map((d) => ({ slug: d.slug, title: d.title, url: `/api/agent-docs?f=${d.slug}` }));
  if (handbookReviewReady()) docs.splice(1, 0, { slug: "review-handbook", title: "Agent Handbook", url: "/api/agent-docs?f=review-handbook" });
  return docs;
}

export function packetLinks(origin: string, token: string) {
  return PACKET_DOCS.map((d) => ({ slug: d.slug, title: d.title, url: `${origin}/api/agent-docs?f=${d.slug}&t=${encodeURIComponent(token)}` }));
}

export function officeDocumentLinks(origin: string, token: string) {
  void token;
  return PACKET_DOCS.map(d => ({...d, url: `${origin}/api/agent-docs?f=${d.slug}&office=1${d.sign ? "" : "&current=1"}`}));
}

export function fileFor(slug: string, version = ACTIVE_PACKET_VERSION) {
  const r = REVIEW_DOCS.find((d) => d.slug === slug);
  if (r) return { file: versionedFile(r.file, version), name: `Prime 1 Realty - ${r.title}.pdf` };
  if (slug === "review-handbook") return { file: versionedFile("review/independent-contractor-handbook-review.pdf", version), name: "Prime 1 Realty - Agent Handbook (review copy).pdf" };
  const p = PACKET_DOCS.find((d) => d.slug === slug);
  if (p) return { file: versionedFile(`${p.slug}.pdf`, version), name: `Prime 1 Realty - ${p.title.replace(/&/g, "and")}.pdf` };
  return null;
}

/**
 * The repo is public, so production has only the encrypted copies in /onboarding-encrypted (AES-256-GCM:
 * 12-byte IV, 16-byte tag, ciphertext), made by scripts/encrypt-agent-docs.mjs and decrypted with AGENT_DOCS_KEY.
 * Local checkouts that have the plain PDFs in /private/onboarding read those directly.
 */
const ENC_DIR = path.join(process.cwd(), "onboarding-encrypted");

function docsKey(version: string = LEGACY_PACKET_VERSION) {
  // Keep the historical immutable decryption key intact. R3 has independent key material.
  const raw = version === R3_PACKET_VERSION ? process.env.AGENT_DOCS_R3_KEY : process.env.AGENT_DOCS_KEY;
  const k = Buffer.from(raw ?? "", "base64");
  return k.length === 32 ? k : null;
}

/** True when the documents can be served (plain local copies, or the decryption key is set). */
export const docsAvailable = () => process.env.VERCEL_ENV !== "production" || (Boolean(docsKey(ACTIVE_PACKET_VERSION)) && (ACTIVE_PACKET_VERSION === LEGACY_PACKET_VERSION || existsSync(path.join(ENC_DIR, "versions", ACTIVE_PACKET_VERSION, "manifest.json"))));

export async function readDocFile(file: string) {
  if (process.env.VERCEL_ENV !== "production") {
    try { return await readFile(path.join(DIR, file)); } catch { /* use encrypted files */ }
  }
  {
    const version = file.startsWith("versions/") ? file.split("/")[1] : LEGACY_PACKET_VERSION;
    const key = docsKey(version);
    if (!key) throw new Error("Agent documents unavailable: document key is not set");
    const encFile = `${file}.enc`;
    const blob = await readFile(path.join(ENC_DIR, encFile));
    if (!file.startsWith("versions/")) {
      const expected = (legacyCiphertext as Record<string, string>)[encFile];
      if (!expected || documentHash(blob) !== expected) throw new Error("Legacy document archive integrity verification failed");
    } else {
      const [prefix, version, ...rest] = file.split("/");
      const manifest = JSON.parse(await readFile(path.join(ENC_DIR, prefix, version, "manifest.json"), "utf8")) as Record<string, string>;
      const expected = manifest[rest.join("/") + ".enc"];
      if (!expected || documentHash(blob) !== expected) throw new Error("Versioned document archive integrity verification failed");
    }
    const d = createDecipheriv("aes-256-gcm", key, blob.subarray(0, 12));
    d.setAuthTag(blob.subarray(12, 28));
    return Buffer.concat([d.update(blob.subarray(28)), d.final()]);
  }
}
