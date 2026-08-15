// @ts-check
import { defineConfig } from "astro/config";

// `PUBLIC_SITE_URL` / `PUBLIC_SITE_BASE` let deployments (Linode, another
// custom domain, or local preview) override the canonical site URL and base
// path without code changes. The site deploys to a custom domain (Linode),
// not GitHub Pages, so the base path defaults to root.
const siteUrl = process.env.PUBLIC_SITE_URL ?? "https://getsanne.app";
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
