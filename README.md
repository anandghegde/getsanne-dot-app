# getsanne-dot-app

Static, light-only launch site for [Sanne](https://github.com/anandghegde/sanne) — native macOS
gestures for Magic Mouse and trackpad. Built with [Astro](https://astro.build), deployed to
GitHub Pages by default, with optional Linode hosting support (see below).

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

## Hosting on Linode

Since this is a fully static build, it can also be hosted on a Linode instance instead of, or
in addition to, GitHub Pages. This is purely opt-in: the `build-linode` / `deploy-linode` jobs in
`.github/workflows/site.yml` are skipped entirely until the `LINODE_HOST` repository variable is
set, so nothing changes for the default GitHub Pages flow until you configure it.

### One-time server setup

1. Create a Linode instance (a Nanode is plenty) running Debian or Ubuntu, and point your
   domain's DNS A/AAAA record at its IP.
2. Copy the provisioning script and Caddy config to it, then run the script as root:

   ```bash
   scp deploy/setup-linode.sh deploy/Caddyfile root@<linode-ip>:/tmp/
   ssh root@<linode-ip> "DOMAIN=example.com DEPLOY_USER=deploy bash /tmp/setup-linode.sh"
   ```

   This installs [Caddy](https://caddyserver.com) (automatic HTTPS), creates a `deploy` user and
   the site directory, writes `/etc/caddy/Caddyfile` from `deploy/Caddyfile`, and generates an
   SSH key pair for GitHub Actions to deploy with (printed at the end of the script's output).

3. In the GitHub repository (Settings → Secrets and variables → Actions), add:
   - Variables: `LINODE_HOST` (the instance's IP/hostname — setting this is what turns the
     Linode jobs on), `LINODE_USER` (`deploy` by default), `LINODE_DEPLOY_PATH` (defaults to
     `/var/www/getsanne-dot-app/current`), `LINODE_SITE_URL` (e.g. `https://example.com`).
   - Secret: `LINODE_SSH_KEY` — the private key printed by the setup script.

### Ongoing deploys

Once those are set, every push to `main` builds the site a second time with
`PUBLIC_SITE_URL=$LINODE_SITE_URL` and `PUBLIC_SITE_BASE=/` (independent from the GitHub Pages
build, since the two targets usually serve from different domains/base paths) and `rsync`s the
result to the instance over SSH. The download/checksum links are unaffected either way — they
always point at the GitHub Release, regardless of where the site itself is hosted.
