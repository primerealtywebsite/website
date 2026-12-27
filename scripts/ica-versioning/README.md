# ICA document-control release candidate (local only, 27 Dec 2026)

The live website was not paused or changed. The current source baseline included the Listing Studio release; all 12 pre-existing encrypted files remain byte-for-byte intact. The contract control patch intentionally does not replace, register or activate any new agreement.

## What the patch does
- Freeze the existing encrypted PDF paths as the legacy packet; verify their ciphertext against a checked-in checksum manifest.
- Register future releases by explicit version in source. Store each complete packet in its own never-overwritten encrypted folder. Preserve old versions for old links.
- Bind a broker-approved version to new approval tokens and propagate it across signing, payment and affiliation. Pre-version signed tokens resolve only to legacy files.
- Require the signing screen's version and reviewed SHA-256 digest to match the server's exact current packet; reject stale/unknown versions or acknowledgments that do not match. Include version and exact file hashes in newly signed tokens and the signature record.
- Verify each signed PDF's expected SHA-256 on retrieval when that signed token contains hashes. Legacy tokens lack the new hashes and require separate reconciliation against the original signature notices.
- Preserve separate versioned public review and approved-only signing packets. Never publish broker-signed PDFs as public review documents.

## Verification gates before production release
- Reconcile original individually executed ICA and handbook bytes to each original signing notice and preserve full signer evidence in a private brokerage archive. Legacy existing files cannot be represented as verified originals merely because a baseline has been frozen.
- Require final broker and counsel approval of the corrected ICA, handbook, applicable compensation schedules, fee and signature fields, optional Producer Advantage election, commercial software policy and geography. Remove review-only watermarks only from approved final artifacts. Verify review-copy and signing packet scope, page counts, correct form fields, signer roles and exact document version. Review the signature form's acknowledgment labels for the actual release; this legacy-only patch preserves its current label list.
- Encrypt a complete new version using the existing approved production document key in an authorized secure environment. NEVER publish plaintext, secret keys, actual advisor or seller data. The script refuses to replace an existing version. Validate the manifest and output, then explicitly register/activate the exact approved new version in source. Approved applicants holding obsolete links will need current broker approval before signing; their applications and already signed links remain accessible.
- Keep the former deployment for rollback and do a protected preview using fictional data only; verify public recruitment remains open, existing legacy access, rejected unaffiliated access, actual e-sign capture, payment and affiliation propagation, and unchanged Listing Studio/public inquiry routes. No production test e-signing or real notices without separate authorization.
- Obtain broker approval of the complete release. Preserve historical records and keep a separately controlled, durable evidence archive; the existing email/token workflow is not itself a complete permanent evidence archive. This patch is not a substitute for that archive or for legal review.

Run offline tests: node scripts/ica-versioning/test.mjs
