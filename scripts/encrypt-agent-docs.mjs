// Encrypts the agent onboarding PDFs (private/onboarding, gitignored) into onboarding-encrypted/ (committed).
// The repo is public, so only ciphertext is committed. Production decrypts with AGENT_DOCS_KEY (Vercel env).
// Usage: AGENT_DOCS_KEY=<base64 32 bytes> node scripts/encrypt-agent-docs.mjs
// New key: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
import { createCipheriv, randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const key = Buffer.from(process.env.AGENT_DOCS_KEY ?? "", "base64");
if (key.length !== 32) throw new Error("AGENT_DOCS_KEY must be 32 bytes, base64");
const SRC = "private/onboarding";
const OUT = "onboarding-encrypted";
await rm(OUT, { recursive: true, force: true });
async function walk(dir) {
  for (const e of await readdir(path.join(SRC, dir), { withFileTypes: true })) {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) await walk(rel);
    else if (e.name.endsWith(".pdf")) {
      const iv = randomBytes(12);
      const c = createCipheriv("aes-256-gcm", key, iv);
      const body = Buffer.concat([c.update(await readFile(path.join(SRC, rel))), c.final()]);
      await mkdir(path.join(OUT, dir), { recursive: true });
      await writeFile(path.join(OUT, `${rel}.enc`), Buffer.concat([iv, c.getAuthTag(), body]));
      console.log("encrypted", rel);
    }
  }
}
await walk("");
