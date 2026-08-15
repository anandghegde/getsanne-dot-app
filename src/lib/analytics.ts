// Provider-neutral analytics adapter for the website only. The Sanne app
// itself remains local-only and is never described as sending telemetry.
//
// Two provider paths, selected purely by which env vars are set:
//   - GA4 (default when `PUBLIC_GA_ID` is set): consent-gated, denied by
//     default, only loads in production, no PII / gesture / app data.
//   - Plausible (when `PUBLIC_PLAUSIBLE_DOMAIN` is set): cookie-free, no
//     consent banner required.
// Both paths expose the exact same tracking function names so callers never
// need to know which provider is active.

type Provider = "ga4" | "plausible" | "none";

const GA_ID = import.meta.env.PUBLIC_GA_ID as string | undefined;
const PLAUSIBLE_DOMAIN = import.meta.env.PUBLIC_PLAUSIBLE_DOMAIN as string | undefined;
const IS_PROD = import.meta.env.PROD === true;

const PROVIDER: Provider = PLAUSIBLE_DOMAIN ? "plausible" : GA_ID ? "ga4" : "none";
const CONSENT_KEY = "sanne-site-analytics-consent";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    plausible?: (event: string, options?: { props?: Record<string, unknown> }) => void;
  }
}

let ga4Loaded = false;
let consentGranted = false;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof document !== "undefined";
}

function gtag(...args: unknown[]): void {
  if (!isBrowser()) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(args);
}

function loadGa4Script(): void {
  if (ga4Loaded || !GA_ID || !isBrowser()) return;
  ga4Loaded = true;
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(script);
  gtag("js", new Date());
  gtag("config", GA_ID, { send_page_view: false, anonymize_ip: true });
}

function loadPlausibleScript(): void {
  if (!PLAUSIBLE_DOMAIN || !isBrowser()) return;
  if (document.querySelector('script[data-sanne-plausible="true"]')) return;
  const script = document.createElement("script");
  script.defer = true;
  script.dataset.domain = PLAUSIBLE_DOMAIN;
  script.dataset.sannePlausible = "true";
  script.src = "https://plausible.io/js/script.js";
  document.head.appendChild(script);
}

/**
 * Sets up the active provider. Must run once, as early as possible (e.g. from
 * a small inline script in the document head/body). GA4 starts with
 * `analytics_storage` denied and only upgrades after `grantConsent()` runs;
 * Plausible is cookie-free and loads immediately since no consent gate
 * applies.
 */
export function initAnalytics(): void {
  if (!isBrowser() || !IS_PROD) return;

  if (PROVIDER === "plausible") {
    loadPlausibleScript();
    return;
  }

  if (PROVIDER === "ga4") {
    gtag("consent", "default", {
      analytics_storage: "denied",
      ad_storage: "denied",
    });
    if (window.localStorage?.getItem(CONSENT_KEY) === "granted") {
      grantConsent();
    }
  }
}

export function hasStoredConsentChoice(): boolean {
  if (!isBrowser()) return false;
  return window.localStorage?.getItem(CONSENT_KEY) != null;
}

export function isConsentRequired(): boolean {
  return PROVIDER === "ga4";
}

export function grantConsent(): void {
  if (PROVIDER !== "ga4") return;
  consentGranted = true;
  if (isBrowser()) window.localStorage?.setItem(CONSENT_KEY, "granted");
  gtag("consent", "update", { analytics_storage: "granted" });
  loadGa4Script();
  trackPageView();
}

export function denyConsent(): void {
  if (PROVIDER !== "ga4") return;
  consentGranted = false;
  if (isBrowser()) window.localStorage?.setItem(CONSENT_KEY, "denied");
  gtag("consent", "update", { analytics_storage: "denied" });
}

function send(eventName: string, params: Record<string, unknown> = {}): void {
  if (!IS_PROD || !isBrowser()) return;

  if (PROVIDER === "plausible") {
    window.plausible?.(eventName, { props: params });
    return;
  }

  if (PROVIDER === "ga4" && consentGranted) {
    gtag("event", eventName, params);
  }
}

export function trackPageView(): void {
  if (!isBrowser()) return;
  send("page_view", {
    page_location: window.location.href,
    page_path: window.location.pathname,
  });
}

export function trackDownloadClick({
  version,
  placement,
}: {
  version: string;
  placement?: string;
}): void {
  send("download_click", { version, placement });
}

export function trackGithubClick(): void {
  send("github_click");
}

export function trackReleaseNotesClick(): void {
  send("release_notes_click");
}

export function trackSectionView({ section }: { section: string }): void {
  send("section_view", { section });
}
