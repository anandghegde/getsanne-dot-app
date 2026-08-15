// @ts-check
import { defineConfig } from "astro/config";

// `PUBLIC_SITE_URL` lets deployments (GitHub Pages, a custom domain, or local
// preview) override the canonical site URL and base path without code changes.
const siteUrl = process.env.PUBLIC_SITE_URL ?? "https://anandghegde.github.io";
const base = process.env.PUBLIC_SITE_BASE ?? "/";

export default defineConfig({
  site: siteUrl,
  base,
  trailingSlash: "never",
  output: "static",
  build: {
    format: "directory",
  },
});
