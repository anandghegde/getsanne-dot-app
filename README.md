# getsanne-dot-app

Static, light-only launch site for [Sanne](https://github.com/anandghegde/sanne) — native macOS
gestures for Magic Mouse and trackpad. Built with [Astro](https://astro.build), deployed to
GitHub Pages.

This repository is dedicated to the marketing site (there is no Swift package here), so the
Astro project lives at the repository root rather than nested under a `site/` folder.

## Decision gate

`WEBSITE_IMPLEMENTATION_PLAN.md` asks two questions to be confirmed before launch. Defaults used
in this implementation, per the plan's own fallback guidance:

1. **Public URL** — defaults to the GitHub Pages URL
   (`https://anandghegde.github.io/getsanne-dot-app`), overridable via the `PUBLIC_SITE_URL` and
   `PUBLIC_SITE_BASE` repository variables (see below) once a custom domain is chosen.
2. **Analytics provider** — defaults to **GA4**, gated behind the `PUBLIC_GA_ID` repository
   secret; analytics stays fully inert until that secret is set. Set `PUBLIC_PLAUSIBLE_DOMAIN`
   instead to switch to cookie-free Plausible (see `src/lib/analytics.ts`).

## Development

```bash
npm install
npm run dev       # local dev server
npm run check     # astro check + prettier --check
npm run build     # verifies the GitHub release assets, then builds to dist/
npm run preview   # preview the production build locally
```

## Release data

`VERSION` at the repository root is the single source of truth for the version advertised on the
site. `src/data/release.ts` reads it at build time to derive the GitHub Release tag, DMG URL,
checksum URL, and related links — the site never links to a local or copied DMG. `npm run build`
runs `scripts/verify-release.mjs` first, which fails the build if the expected release assets are
missing (a real 404), but only warns (and falls back to pinned data) if GitHub is unreachable.

When Sanne ships a new version:

1. Update `VERSION` in this repository to match the new release tag.
2. Re-run `npm run build` (or push to `main`) to verify the new DMG/checksum exist and redeploy.

## Cross-repo release trigger

The `anandghegde/sanne` app repository is separate from this site repository, so a GitHub Release
published over there cannot directly fire this repo's `release: published` workflow trigger. To
redeploy automatically right after a Sanne release is published, have that repo's release
workflow call:

```bash
gh api repos/anandghegde/getsanne-dot-app/dispatches \
  -f event_type=sanne-release
```

This repository's `.github/workflows/site.yml` listens for that `repository_dispatch` event (in
addition to pushes to `main`, pull requests, its own releases, and manual `workflow_dispatch`).

## Deployment

`.github/workflows/site.yml` runs format/type checks and the build on every push and pull
request, uploads a build artifact for PR preview, and deploys `dist/` to GitHub Pages on `main`
(after checks pass). Configure these in the repository settings before the first deploy:

- Settings → Pages → Source: GitHub Actions.
- Repository variable `PUBLIC_SITE_URL` (and `PUBLIC_SITE_BASE` if not serving from
  `/getsanne-dot-app`) once a custom domain is confirmed.
- Repository secret `PUBLIC_GA_ID`, or variable `PUBLIC_PLAUSIBLE_DOMAIN`, once the analytics
  provider is confirmed.
