// Packs the built extension into a signed .crx file.
// Usage: node scripts/pack-crx.mjs <private-key.pem> <output.crx> [build-dir]
//
// The manifest's "key" fixes the extension ID to the original Tabs Outliner ID,
// whose private key we don't have. Chrome derives a .crx's ID from the signing key,
// so the packed copy gets "key" set to the public half of our signing key.
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createHash, createPublicKey } from "node:crypto";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import writeCRX3File from "crx3";

const [keyPath, crxPath, buildDir = ".output/chrome-mv3"] = process.argv.slice(2);
if (!keyPath || !crxPath) {
  console.error("Usage: node scripts/pack-crx.mjs <private-key.pem> <output.crx> [build-dir]");
  process.exit(1);
}
// crx3 creates a new key when the file is missing; fail instead, so the ID never changes by accident.
if (!existsSync(keyPath)) {
  console.error(`Private key not found: ${keyPath}`);
  process.exit(1);
}
if (!existsSync(join(buildDir, "manifest.json"))) {
  console.error(`No manifest.json in ${buildDir}; run npm run build first.`);
  process.exit(1);
}

const publicKeyDer = createPublicKey(readFileSync(keyPath)).export({ type: "spki", format: "der" });
// Chrome's extension ID: first 16 bytes of SHA-256 of the public key, as letters a-p.
const extensionId = [...createHash("sha256").update(publicKeyDer).digest().subarray(0, 16)]
  .map((b) => String.fromCharCode(97 + (b >> 4), 97 + (b & 15)))
  .join("");

const staging = mkdtempSync(join(tmpdir(), "crx-"));
try {
  cpSync(buildDir, staging, { recursive: true });
  const manifestPath = join(staging, "manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  manifest.key = publicKeyDer.toString("base64");
  writeFileSync(manifestPath, JSON.stringify(manifest));

  await writeCRX3File([staging], { keyPath: resolve(keyPath), crxPath: resolve(crxPath) });
  console.log(`CRX file created at ${crxPath} (extension ID ${extensionId})`);
} finally {
  rmSync(staging, { recursive: true, force: true });
}
