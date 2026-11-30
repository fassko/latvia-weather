export const APP_STORE_ID = "6820900202";
export const ANDROID_PACKAGE = "com.fassko.latviaweather.lv";

export const APP_STORE_URL = `https://apps.apple.com/lv/app/latvia-weather/id${APP_STORE_ID}`;
export const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;

/**
 * - `ios-safari`: Safari renders the native Smart App Banner from the
 *   `apple-itunes-app` meta tag, so the custom banner must stay hidden.
 * - `ios-other`: Chrome, Firefox and in-app browsers on iOS ignore that tag.
 * - `android-intent`: browsers that resolve `intent://` URLs, which open the
 *   app at the same page when installed and fall back to Google Play.
 * - `android-other`: WebViews and browsers without reliable intent support.
 */
export type MobilePlatform =
  | "ios-safari"
  | "ios-other"
  | "android-intent"
  | "android-other"
  | "other";

const IOS_NON_SAFARI = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|YaBrowser/;

export function detectMobilePlatform(userAgent: string, maxTouchPoints = 0): MobilePlatform {
  const isIPadDesktopMode = /Macintosh/.test(userAgent) && maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(userAgent) || isIPadDesktopMode) {
    const isSafari =
      /Version\/[\d.]+.*Safari\//.test(userAgent) && !IOS_NON_SAFARI.test(userAgent);
    return isSafari ? "ios-safari" : "ios-other";
  }

  if (/Android/.test(userAgent)) {
    const isWebView = /; wv\)/.test(userAgent);
    const supportsIntents = /Chrome\/|SamsungBrowser\//.test(userAgent) && !/Firefox\//.test(userAgent);
    return supportsIntents && !isWebView ? "android-intent" : "android-other";
  }

  return "other";
}

/**
 * Opens `pageUrl` inside the Android app when it is installed and handles the
 * link, otherwise Chrome follows `browser_fallback_url` to the Play listing.
 */
export function buildAndroidIntentUrl(pageUrl: string, referrer = "web_banner"): string {
  const url = new URL(pageUrl);
  const fallback = `${PLAY_STORE_URL}&referrer=${encodeURIComponent(`utm_source=${referrer}`)}`;
  return (
    `intent://${url.host}${url.pathname}${url.search}` +
    `#Intent;scheme=${url.protocol.replace(":", "")};package=${ANDROID_PACKAGE};` +
    `S.browser_fallback_url=${encodeURIComponent(fallback)};end`
  );
}

/** Short, locale-free link that sends each phone to its store. Used by QR codes. */
export const GET_APP_PATH = "/get-app";

/**
 * Where an app link was shown, e.g. `home_card`, `map_strip`, `nav`. Kept as
 * a closed set so analytics stay readable and the redirect can't be abused to
 * stuff arbitrary text into store referrers.
 */
export const APP_PROMO_SOURCES = [
  "home_card",
  "warnings",
  "map_strip",
  "map_chip",
  "not_found",
  "nav",
  "footer",
  "apps_page",
  "qr",
] as const;
export type AppPromoSource = (typeof APP_PROMO_SOURCES)[number];

export function isAppPromoSource(value: string | null | undefined): value is AppPromoSource {
  return APP_PROMO_SOURCES.includes(value as AppPromoSource);
}

/**
 * App Store campaign links need the provider token from App Store Connect
 * (Analytics → Campaigns). Without it `ct` is ignored, so it is only added
 * when `NEXT_PUBLIC_APP_STORE_PROVIDER_TOKEN` is set.
 */
export function buildAppStoreUrl(
  source?: AppPromoSource,
  providerToken = process.env.NEXT_PUBLIC_APP_STORE_PROVIDER_TOKEN,
): string {
  if (!source || !providerToken) return APP_STORE_URL;
  const params = new URLSearchParams({ pt: providerToken, ct: source, mt: "8" });
  return `${APP_STORE_URL}?${params.toString()}`;
}

export function buildPlayStoreUrl(source?: AppPromoSource): string {
  if (!source) return PLAY_STORE_URL;
  const referrer = `utm_source=website&utm_medium=${source}`;
  return `${PLAY_STORE_URL}&referrer=${encodeURIComponent(referrer)}`;
}

/**
 * Path for `/get-app`, tagged with the placement that produced the link.
 * `locale` picks the /apps page language for visitors who aren't on a phone.
 */
export function buildGetAppPath(source: AppPromoSource, locale?: string): string {
  const params = new URLSearchParams({ src: source });
  if (locale) params.set("lang", locale);
  return `${GET_APP_PATH}?${params.toString()}`;
}

/**
 * Store for a `/get-app` visit. Desktop and unknown devices return `null` so
 * the caller can send them to the localized /apps page instead.
 */
export function resolveStoreRedirect(
  userAgent: string,
  source?: AppPromoSource,
): string | null {
  const platform = detectMobilePlatform(userAgent);
  if (platform === "ios-safari" || platform === "ios-other") {
    return buildAppStoreUrl(source);
  }
  if (platform === "android-intent" || platform === "android-other") {
    return buildPlayStoreUrl(source);
  }
  return null;
}
