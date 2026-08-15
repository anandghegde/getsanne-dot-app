#!/usr/bin/env node
// Verifies that the GitHub release DMG and checksum referenced by the
// current VERSION file actually exist before we build the site around them.
//
// Network errors (offline machine, DNS failure, GitHub outage) are treated as
// warnings so local/offline builds still succeed using the pinned release
// data in `src/data/release.ts`. A definitive non-2xx response (404, etc.) is
// treated as a real failure: it means VERSION points at a release that was
// never published, and the build should stop rather than ship a broken
// download link.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const REPO = "anandghegde/sanne";

function readVersion() {
  try {
    return readFileSync(path.join(root, "VERSION"), "utf-8").trim();
  } catch {
    return "0.2.0";
  }
}

const version = readVersion();
const tag = `v${version}`;
const dmgUrl = `https://github.com/${REPO}/releases/download/${tag}/Sanne-${version}.dmg`;
const checksumUrl = `${dmgUrl}.sha256`;

async function checkUrl(url) {
  try {
    const response = await fetch(url, { method: "HEAD", redirect: "follow" });
    return { reachable: true, ok: response.ok, status: response.status };
  } catch (error) {
    return { reachable: false, ok: false, status: null, error };
  }
}

function report(name, url, result) {
  if (!result.reachable) {
    console.warn(
      `[verify-release] Could not reach ${name} at ${url} (${result.error?.message ?? "network error"}). ` +
        "Skipping network verification for this build and relying on pinned release data.",
    );
    return true;
  }
  if (!result.ok) {
    console.error(`[verify-release] ${name} responded with HTTP ${result.status}: ${url}`);
    return false;
  }
  console.log(`[verify-release] ${name} OK (HTTP ${result.status}): ${url}`);
  return true;
}

const [dmgResult, checksumResult] = await Promise.all([checkUrl(dmgUrl), checkUrl(checksumUrl)]);
const dmgOk = report("DMG asset", dmgUrl, dmgResult);
const checksumOk = report("Checksum asset", checksumUrl, checksumResult);

if (!dmgOk || !checksumOk) {
  console.error(
    `[verify-release] Release verification failed for ${tag}. Publish the matching GitHub release ` +
      "assets, or update the VERSION file, before building the site.",
  );
  process.exit(1);
}

console.log(`[verify-release] Verified GitHub release assets for ${tag}.`);
