export const CONSENT_COOKIE = "lw_cookie_consent";
export const GTM_ID = "GTM-K32MWD64";

type Gtag = (...args: unknown[]) => void;

/** Tell Google Consent Mode about the visitor's analytics choice. */
export function updateGoogleConsent(analytics: boolean) {
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  gtag?.("consent", "update", {
    analytics_storage: analytics ? "granted" : "denied",
  });
}
