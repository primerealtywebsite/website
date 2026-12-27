// Append-only, private PDF packaging. NEVER overwrite a released packet.
// Usage: AGENT_DOCS_KEY=<base64 32 bytes> node scripts/encrypt-agent-docs.mjs <new-version>
// Input: private/onboarding/versions/<new-version>/, containing a complete reviewed packet.
// Output: onboarding-encrypted/versions/<new-version>/, encrypted PDFs + ciphertext manifest.
// The broker must approve a separate source update registering and activating the new version.
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const version = process.argv[2] ?? "";
if (!/^\d{4}\.\d{2}\.\d{2}-R[1-9]\d*$/.test(version)) throw new Error("Supply a new release version such as 2026.12.27-R1");
const key = Buffer.from(process.env.AGENT_DOCS_KEY ?? "", "base64");
if (key.length !== 32) throw new Error("AGENT_DOCS_KEY must be 32 bytes, base64");
const source = path.join("private/onboarding/versions", version);
const parent = "onboarding-encrypted/versions";
const target = path.join(parent, version);
const staging = path.join(parent, ".staging-" + version + "-" + randomBytes(8).toString("hex"));
const required = [
 "independent-contractor-agreement.pdf", "independent-contractor-handbook.pdf", "onboarding-checklist.pdf",
 "brokerage-procedures-support.pdf", "agent-training-resources.pdf", "transaction-submission-workflow.pdf",
 "title-closing-companies.pdf", "mortgage-financing.pdf", "legal-resources.pdf", "property-service-vendors.pdf",
 "review/independent-contractor-agreement-review.pdf", "review/independent-contractor-handbook-review.pdf", "review/onboarding-checklist.pdf",
];
await mkdir(parent,{recursive:true});
try { await stat(target); throw new Error("Release already exists; never replace it"); } catch (e) { if(e.code!=="ENOENT") throw e; }
await mkdir(staging,{mode:0o700});
const manifest={};
try {
 for (const rel of required) {
  const plain=await readFile(path.join(source,rel));
  if(!plain.subarray(0,5).equals(Buffer.from("%PDF-"))) throw new Error("Invalid PDF: "+rel);
  const iv=randomBytes(12), cipher=createCipheriv("aes-256-gcm",key,iv);
  const encrypted=Buffer.concat([iv,Buffer.alloc(0),cipher.update(plain),cipher.final()]);
  const file=Buffer.concat([encrypted.subarray(0,12),cipher.getAuthTag(),encrypted.subarray(12)]);
  const dest=path.join(staging,rel+".enc");
  await mkdir(path.dirname(dest),{recursive:true,mode:0o700});
  await writeFile(dest,file,{flag:"wx",mode:0o600});
  manifest[rel+".enc"]=createHash("sha256").update(file).digest("hex");
 }
 await writeFile(path.join(staging,"manifest.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
 // Reserve final directory exclusively: never overwrite even an empty concurrent release.
 await mkdir(target,{mode:0o700});
 // Rename each staged entry into the new directory; no replacement path exists in a reserved target.
 for (const entry of await readdir(staging)) await rename(path.join(staging,entry),path.join(target,entry));
 console.log("Created immutable encrypted release",version,"with",required.length,"PDFs; activation is separate.");
} finally {
 await rm(staging,{recursive:true,force:true});
}
