# Sanne Launch Site Implementation Plan

This document is an execution plan for building and launching a light-only Sanne product site. An implementation agent should complete the phases in order and stop only at the decision gates or when a verification check fails.

## 0. Scope and Defaults

### Goal

Build a static, responsive launch site that:

- Explains Sanne's Magic Mouse, trackpad, window, keyboard, and customization features.
- Sends every download to the GitHub Release DMG.
- Reports site visits and meaningful CTA events.
- Communicates that the Sanne app itself is local-only.
- Uses a light, macOS-inspired visual system with no dark mode.

### Assumptions

- The site lives in this repository under `site/`.
- The default deployment target is GitHub Pages from GitHub Actions.
- The initial public URL is the repository's GitHub Pages URL unless a custom domain is supplied.
- The current release is `0.2.0` and the release convention remains `Sanne-<VERSION>.dmg`.
- No backend, account system, newsletter, comments, or app telemetry is required.

### Decision gate before implementation

Confirm these two values before deploying:

1. Public site URL/custom domain.
2. Analytics provider: GA4 (recommended when acquisition attribution matters) or Plausible (recommended when cookie-free measurement is preferred).

Until confirmed, use GitHub Pages and GA4 behind an environment variable.

## 1. Repository and Tooling Setup

### Files to add

```text
site/
  src/
    pages/index.astro
    components/Header.astro
    components/Hero.astro
    components/TrustStrip.astro
    components/FeatureGrid.astro
    components/GestureShowcase.astro
    components/InstallSteps.astro
    components/PrivacySection.astro
    components/Footer.astro
    data/release.ts
    lib/analytics.ts
    styles/tokens.css
    styles/global.css
  public/images/
  public/favicon.png
  astro.config.mjs
  package.json
  tsconfig.json
  README.md
.github/workflows/site.yml
```

### Steps

1. Create the `site/` Astro project with TypeScript and static output.
2. Keep all site dependencies isolated from the Swift package.
3. Add scripts: `dev`, `build`, `preview`, `check`, and `test`.
4. Configure the site base path for GitHub Pages; make it overridable by `PUBLIC_SITE_URL`.
5. Add `.gitignore` entries for `site/node_modules/` and `site/dist/`.

### Verification

- `cd site && npm install` succeeds.
- `npm run build` produces static files in `site/dist/`.
- The existing Swift test suite remains unchanged and still passes.

## 2. Release Data and Download Contract

### Current release values

- Version: `0.2.0`
- Tag: `v0.2.0`
- DMG: `https://github.com/anandghegde/sanne/releases/download/v0.2.0/Sanne-0.2.0.dmg`
- Checksum: `https://github.com/anandghegde/sanne/releases/download/v0.2.0/Sanne-0.2.0.dmg.sha256`
- SHA-256: `abed733ffcb1c1a47488aaccf938e3549362c9ef517c5d79732b7b3dfe00dbe5`

### Implementation

1. Read the root `VERSION` file during the site build.
2. Generate the release tag and filenames from that value.
3. Store the generated values in `site/src/data/release.ts` or an equivalent build-time data module.
4. Use the GitHub release URL for every download CTA; never use `dist/` or a copied website asset.
5. Include a visible version label and a checksum link in the install section/footer.
6. Add a build-time check that the expected GitHub release asset exists.
7. Keep a pinned release fallback so local builds do not fail when GitHub is unavailable.

### Verification

- The rendered download link contains `github.com/anandghegde/sanne/releases/download/`.
- The filename exactly matches `Sanne-${VERSION}.dmg`.
- A `HEAD` or `GET` request to the link resolves to the GitHub DMG.
- The checksum link resolves to the matching `.sha256` asset.
- No page link references a local DMG or a guessed unversioned asset name.

## 3. Visual System

### CSS tokens

Use these starting tokens in `site/src/styles/tokens.css`:

```css
:root {
  color-scheme: light;
  --bg: #f7f9fc;
  --surface: #ffffff;
  --ink: #182230;
  --muted: #667085;
  --line: #e7ecf2;
  --blue: #0a84ff;
  --green: #1eaf61;
  --orange: #ff8a4c;
  --content: 1120px;
  --radius: 8px;
}
```

### Typography

- Use `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif`.
- Use `SFMono-Regular, Menlo, monospace` for versions and checksums.
- Desktop hero: approximately `64px / 68px`.
- Mobile hero: approximately `44px / 48px`.
- Body: approximately `18px / 28px`.
- Do not use negative letter spacing.

### Layout and interaction rules

- Maximum content width: `1120px`.
- Desktop gutters: `32px`; mobile gutters: `20px`.
- Section spacing: `88px` to `112px`.
- Rounded cards use a radius of `8px` or less.
- Do not add a dark theme, gradients, decorative blobs, or nested cards.
- Use Lucide icons through `@lucide/astro` for `Download`, `Github`, `ArrowRight`, `Mouse`, `Hand`, `Keyboard`, `Command`, `ShieldCheck`, `ExternalLink`, `Check`, and `Menu`.
- Every icon-only control has an accessible name and tooltip.
- Add `prefers-reduced-motion` handling; transitions should remain subtle.

### Image preparation

Use the existing screenshots as product evidence:

- `screenshots/bettershot_1786173388143.png`: Home/status view.
- `screenshots/bettershot_1786173394373.png`: Magic Mouse gestures.
- `screenshots/bettershot_1786173405417.png`: Window gestures.
- `Resources/AppIcon.png`: favicon and brand mark.

Before adding them to `site/public/images/`:

1. Crop the black surrounding canvas so the app window is the subject.
2. Export WebP or AVIF variants and retain a PNG fallback.
3. Use descriptive filenames and alt text.
4. Do not use the GitHub release screenshot as a site hero image; it is only a release-reference capture.

## 4. Page Implementation

### Header

- Sanne icon/wordmark on the left.
- Links to Features, How it works, Privacy, and GitHub.
- Primary “Download for macOS” button with a download icon.
- Mobile menu with keyboard-accessible focus and Escape-to-close behavior.

### Hero

- H1: `Sanne`.
- Supporting copy: `Native gestures for Magic Mouse and trackpad. Opinionated defaults, fully customizable.`
- Primary CTA: `Download for macOS`.
- Secondary CTA: `View on GitHub`.
- Supporting metadata: `macOS 13+ · Free and open source · MIT`.
- Make the real Sanne screenshot the dominant first-viewport visual, centered within the same hero band as the text rather than placing copy in a separate media card.
- Ensure a hint of the next section remains visible at mobile and desktop heights.

### Trust strip

Show four concise points: `No account`, `Nothing leaves this Mac`, `Every default is editable`, and `MIT licensed`.

### Feature sections

Build four product-focused sections:

1. Magic Mouse: silent taps, multi-finger actions, tip-tap, and drag.
2. Window management: title-bar snap, halves, thirds, quarters, maximize, and minimize.
3. Trackpad and keyboard: swipes, taps, keyboard snap shortcuts, and display movement.
4. Customization: per-app bindings, scripts, presets, import/export, and HUD feedback.

Use screenshots, gesture diagrams, and concise labels. Do not invent testimonials, user counts, or performance claims.

### Gesture showcase

- Provide tabs for Magic Mouse, Trackpad, Windows, and Keyboard.
- Each tab maps a gesture to an action.
- Use arrows and the existing gesture language from `Sources/Sanne/UI/Theme/GestureDiagram.swift` as visual reference.
- Make the tab state accessible and usable without JavaScript where practical.

### Install steps

Show three steps:

1. Download the GitHub DMG.
2. Drag Sanne to Applications.
3. Enable Accessibility under `System Settings → Privacy & Security → Accessibility`.

Link the release notes and README for troubleshooting and requirements.

### Privacy section

State that Sanne stores gestures, remaps, scripts, and logs locally. Explain separately what the website analytics collect, if anything.

### Footer

Include GitHub, Releases, README, Changelog, License, Privacy, current version, and checksum link.

## 5. Analytics

Implement a provider-neutral adapter in `site/src/lib/analytics.ts`:

```text
trackPageView()
trackDownloadClick({ version })
trackGithubClick()
trackReleaseNotesClick()
trackSectionView({ section })
```

### GA4 path

1. Create a GA4 property and web data stream.
2. Store the measurement ID as `PUBLIC_GA_ID` in deployment configuration.
3. Load GA4 only in production.
4. Default `analytics_storage` to denied.
5. Update consent only after the visitor accepts analytics.
6. Track `download_click` with release version and CTA placement.
7. Track GitHub and release-notes clicks separately.
8. Do not send email addresses, app telemetry, gesture data, or identifying query parameters.
9. Add a short analytics disclosure and privacy page.
10. Validate events in GA4 Realtime and DebugView; filter internal traffic.

### Plausible path

If cookie-free analytics are preferred, replace the GA4 adapter with Plausible and retain the same event names. Remove the consent banner only after confirming the applicable privacy requirements.

The website analytics must never be described as Sanne app analytics; the app remains local-only.

## 6. SEO, Accessibility, and Performance

1. Add title: `Sanne — Native gestures for Mac`.
2. Add a concise meta description based on the README product statement.
3. Add canonical URL, Open Graph image, Twitter card, favicon, sitemap, and robots file.
4. Add `SoftwareApplication` JSON-LD with macOS 13+ requirements, MIT license, and download URL.
5. Use semantic landmarks and exactly one H1.
6. Add alt text to all screenshots and `aria-label` to icon-only controls.
7. Verify keyboard navigation, visible focus, contrast, reduced motion, and mobile wrapping.
8. Lazy-load below-fold screenshots and include width/height or aspect-ratio to prevent layout shifts.
9. Keep hero imagery visible and inspectable; do not blur or darken the product UI.

## 7. CI and Deployment

Create `.github/workflows/site.yml` that:

1. Runs on pushes to `main`, pull requests touching `site/**`, and published releases.
2. Installs Node dependencies with a lockfile.
3. Runs formatting/type checks and `npm run build`.
4. Verifies the GitHub release DMG and checksum URLs.
5. Deploys `site/dist/` to GitHub Pages only after all checks pass.
6. Publishes a preview or artifact for pull-request visual review when supported.

For release updates, deploy after the GitHub Release is published so the generated DMG URL already exists.

## 8. Verification Checklist

Run all of these before launch:

- `cd site && npm run check`
- `cd site && npm run build`
- Existing Swift tests still pass.
- Desktop screenshots checked at `1440×1000` and `1024×768`.
- Mobile screenshots checked at `390×844` and `768×1024`.
- No horizontal overflow at any viewport.
- Download CTA resolves to the current GitHub DMG.
- Checksum link resolves to the matching `.sha256` file.
- GitHub and release-note links open correctly.
- Mobile menu opens, closes, and is keyboard accessible.
- Analytics page view and CTA events appear in the selected provider.
- Lighthouse target: 90+ for performance, accessibility, SEO, and best practices.
- `prefers-color-scheme: dark` does not change the rendered site.
- Reduced-motion mode disables nonessential animation.
- Screen-reader labels describe all controls and images.

## 9. Launch and Maintenance

1. Configure the public URL and analytics measurement ID.
2. Merge the site implementation to `main`.
3. Confirm the GitHub Pages deployment and canonical URL.
4. Test the download from a clean browser session and a second device.
5. Announce the site only after analytics and release links are verified.
6. For every Sanne release, update `VERSION`, changelog, release notes, DMG, checksum, and site deployment together.
7. Re-run the download, checksum, responsive, and analytics checks after each release.
