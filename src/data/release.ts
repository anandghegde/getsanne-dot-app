import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Every download must point at the GitHub Release DMG — never a local or
// copied website asset — so this module is the single source of truth for
// the version-derived URLs used across the site.
const REPO = "anandghegde/sanne";

// Pinned fallback so local/offline builds keep working (and keep pointing at
// a real, previously verified release) even if the VERSION file is missing.
const FALLBACK_VERSION = "0.2.0";
const PINNED_SHA256 = "abed733ffcb1c1a47488aaccf938e3549362c9ef517c5d79732b7b3dfe00dbe5";

function readVersion(): string {
  try {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const projectRoot = path.resolve(here, "../..");
    const raw = readFileSync(path.join(projectRoot, "VERSION"), "utf-8");
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : FALLBACK_VERSION;
  } catch {
    return FALLBACK_VERSION;
  }
}

export const version = readVersion();
export const tag = `v${version}`;
export const dmgFilename = `Sanne-${version}.dmg`;
export const checksumFilename = `${dmgFilename}.sha256`;

const releaseBaseUrl = `https://github.com/${REPO}/releases/download/${tag}`;

export const dmgUrl = `${releaseBaseUrl}/${dmgFilename}`;
export const checksumUrl = `${releaseBaseUrl}/${checksumFilename}`;
export const releaseNotesUrl = `https://github.com/${REPO}/releases/tag/${tag}`;
export const githubUrl = `https://github.com/${REPO}`;
export const readmeUrl = `https://github.com/${REPO}#readme`;
export const changelogUrl = `https://github.com/${REPO}/blob/main/CHANGELOG.md`;
export const licenseUrl = `https://github.com/${REPO}/blob/main/LICENSE`;
// Only used as a display fallback; the checksum link itself always points at
// the live, versioned GitHub release asset above.
export const pinnedSha256 = version === FALLBACK_VERSION ? PINNED_SHA256 : undefined;

export const release = {
  version,
  tag,
  dmgFilename,
  checksumFilename,
  dmgUrl,
  checksumUrl,
  releaseNotesUrl,
  githubUrl,
  readmeUrl,
  changelogUrl,
  licenseUrl,
};
