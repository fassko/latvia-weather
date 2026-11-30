import { CONSENT_COOKIE, GTM_ID } from "@/lib/consent";

/**
 * Google Tag Manager with Consent Mode v2. Every Google storage type defaults
 * to "denied", so no Google cookies are set until the visitor opts in via the
 * cookie banner (which calls `updateGoogleConsent`). A returning visitor who
 * already accepted is granted before the container loads.
 *
 * Rendered as a plain inline script in <head> so the tag is present in the
 * server HTML, where Google's tag detection looks for it.
 */
const gtmScript = `
(function (w, d) {
  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }
  w.gtag = w.gtag || gtag;
  var granted = false;
  try {
    var m = d.cookie.match(/(?:^|; )${CONSENT_COOKIE}=([^;]*)/);
    granted = !!m && JSON.parse(decodeURIComponent(m[1])).analytics === true;
  } catch (_) {}
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: granted ? "granted" : "denied",
    wait_for_update: 500
  });
  w.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
  var s = d.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtm.js?id=${GTM_ID}";
  d.head.appendChild(s);
})(window, document);
`.trim();

export function GoogleTagManager() {
  return <script dangerouslySetInnerHTML={{ __html: gtmScript }} />;
}
