"use client";

import type { ComponentType } from "react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { GoogleTagManager } from "@next/third-parties/google";
import { Link } from "@/i18n/navigation";

const CONSENT_COOKIE = "lw_cookie_consent";
const GTM_ID = "GTM-K32MWD64";
const CONSENT_MAX_AGE = 60 * 60 * 24 * 180;
const OPEN_SETTINGS_EVENT = "lw-open-cookie-settings";
export const COOKIE_BANNER_VISIBILITY_EVENT = "lw-cookie-banner-visibility";
/** Wait past typical LCP so the weather hero paints first, not this sheet. */
const BANNER_DELAY_MS = 3500;

type Consent = { analytics: boolean };

function parseConsent(cookie: string): Consent | null {
  const match = cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=([^;]*)`));
  if (!match) return null;

  try {
    const value = JSON.parse(decodeURIComponent(match[1])) as Partial<Consent>;
    return typeof value.analytics === "boolean" ? { analytics: value.analytics } : null;
  } catch {
    return null;
  }
}

function saveConsent(consent: Consent) {
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(consent))};path=/;max-age=${CONSENT_MAX_AGE};SameSite=Lax;Secure`;
  window.dispatchEvent(new Event("lw-cookie-consent-changed"));
}

let bannerVisible = false;
const bannerListeners = new Set<() => void>();
const visibleBannerSources = new Set<string>();

/** Bottom banners share one slot; the assistant FAB hides while any is shown. */
export function setBottomBannerVisible(source: string, visible: boolean) {
  if (visible) visibleBannerSources.add(source);
  else visibleBannerSources.delete(source);
  dispatchBannerVisibility(visibleBannerSources.size > 0);
}

function dispatchBannerVisibility(visible: boolean) {
  if (bannerVisible === visible) return;
  bannerVisible = visible;
  document.documentElement.style.setProperty(
    "--lw-cookie-banner-visible",
    visible ? "1" : "0",
  );
  window.dispatchEvent(
    new CustomEvent(COOKIE_BANNER_VISIBILITY_EVENT, { detail: { visible } }),
  );
  for (const listener of bannerListeners) listener();
}

/** True only after client hydration so we do not flash the banner before cookies are readable. */
function useHasHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

/** Runs optional measurement only after an affirmative, granular choice. */
export function CookieConsent() {
  const t = useTranslations("cookies");
  const hasHydrated = useHasHydrated();
  const cookieSnapshot = useSyncExternalStore(
    (notify) => {
      window.addEventListener("lw-cookie-consent-changed", notify);
      return () => window.removeEventListener("lw-cookie-consent-changed", notify);
    },
    () => document.cookie,
    () => "",
  );
  const consent = useMemo(() => parseConsent(cookieSnapshot), [cookieSnapshot]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bannerDelayElapsed, setBannerDelayElapsed] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [Analytics, setAnalyticsComponent] = useState<ComponentType | null>(null);
  const [SpeedInsights, setSpeedInsightsComponent] = useState<ComponentType | null>(null);

  useEffect(() => {
    const openSettings = () => {
      setAnalytics(consent?.analytics ?? false);
      setSettingsOpen(true);
    };
    window.addEventListener(OPEN_SETTINGS_EVENT, openSettings);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, openSettings);
  }, [consent]);

  useEffect(() => {
    if (!hasHydrated || consent !== null) return;
    const id = window.setTimeout(() => setBannerDelayElapsed(true), BANNER_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [hasHydrated, consent]);

  useEffect(() => {
    if (!consent?.analytics) return;
    void import("@vercel/analytics/react").then(({ Analytics: Component }) =>
      setAnalyticsComponent(() => Component),
    );
    void import("@vercel/speed-insights/next").then(({ SpeedInsights: Component }) =>
      setSpeedInsightsComponent(() => Component),
    );
  }, [consent?.analytics]);

  const choose = (next: Consent) => {
    saveConsent(next);
    setAnalytics(next.analytics);
    setSettingsOpen(false);
  };

  const showCompactBanner =
    hasHydrated && bannerDelayElapsed && consent === null && !settingsOpen;

  useEffect(() => {
    setBottomBannerVisible("cookies", showCompactBanner);
    return () => setBottomBannerVisible("cookies", false);
  }, [showCompactBanner]);

  return (
    <>
      {Analytics ? <Analytics /> : null}
      {SpeedInsights ? <SpeedInsights /> : null}
      {consent?.analytics ? <GoogleTagManager gtmId={GTM_ID} /> : null}
      {showCompactBanner ? (
        <section
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 mx-auto max-w-lg rounded-xl border border-slate-200 bg-white/95 px-3 py-2 shadow-lg backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/95"
          aria-label={t("title")}
          role="region"
        >
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 text-xs leading-5 text-slate-600 dark:text-slate-300">
              {t("bannerShort")}{" "}
              <Link
                href="/privacy"
                className="font-medium text-slate-800 underline underline-offset-2 dark:text-slate-100"
              >
                {t("privacyLink")}
              </Link>
              {" · "}
              <button
                type="button"
                onClick={() => {
                  setAnalytics(false);
                  setSettingsOpen(true);
                }}
                className="font-medium text-slate-800 underline underline-offset-2 dark:text-slate-100"
              >
                {t("manage")}
              </button>
            </p>
            <div className="flex shrink-0 gap-1.5">
              <button
                type="button"
                onClick={() => choose({ analytics: true })}
                className="min-h-10 rounded-lg bg-sky-700 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-800"
              >
                {t("acceptAll")}
              </button>
              <button
                type="button"
                onClick={() => choose({ analytics: false })}
                className="min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                {t("rejectOptional")}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {settingsOpen ? (
        <section
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[51] mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          aria-label={t("settingsTitle")}
          role="dialog"
          aria-modal="true"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t("settingsTitle")}
          </h2>
          <div className="mt-4 space-y-4 text-sm">
            <div>
              <p className="font-medium text-slate-900 dark:text-slate-100">
                {t("necessaryTitle")}
              </p>
              <p className="mt-1 leading-5 text-slate-600 dark:text-slate-300">
                {t("necessaryDescription")}
              </p>
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
              <input
                type="checkbox"
                checked={analytics}
                onChange={(event) => setAnalytics(event.target.checked)}
                className="mt-1 h-4 w-4 accent-sky-700"
              />
              <span>
                <span className="block font-medium text-slate-900 dark:text-slate-100">
                  {t("analyticsTitle")}
                </span>
                <span className="mt-1 block leading-5 text-slate-600 dark:text-slate-300">
                  {t("analyticsDescription")}
                </span>
              </span>
            </label>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => choose({ analytics })}
              className="rounded-lg bg-sky-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-sky-800"
            >
              {t("save")}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t("cancel")}
            </button>
          </div>
        </section>
      ) : null}
    </>
  );
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
}

/** False until the visitor has answered the consent banner (and during SSR). */
export function useCookieConsentDecided(): boolean {
  return useSyncExternalStore(
    (notify) => {
      window.addEventListener("lw-cookie-consent-changed", notify);
      return () => window.removeEventListener("lw-cookie-consent-changed", notify);
    },
    () => parseConsent(document.cookie) !== null,
    () => false,
  );
}

/** Subscribe to consent banner visibility for FAB / chrome collision avoidance. */
export function useCookieBannerVisible(): boolean {
  return useSyncExternalStore(
    (notify) => {
      bannerListeners.add(notify);
      const onEvent = () => notify();
      window.addEventListener(COOKIE_BANNER_VISIBILITY_EVENT, onEvent);
      return () => {
        bannerListeners.delete(notify);
        window.removeEventListener(COOKIE_BANNER_VISIBILITY_EVENT, onEvent);
      };
    },
    () => bannerVisible,
    () => false,
  );
}
