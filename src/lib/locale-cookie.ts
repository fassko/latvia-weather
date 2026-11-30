import { routing, type Locale } from "@/i18n/routing";
import { isLocale } from "@/lib/locale";

/** next-intl's middleware writes the last visited locale to this cookie. */
export const LOCALE_COOKIE_NAME = "NEXT_LOCALE";

/**
 * Locale for URLs without a locale prefix: the visitor's last used language
 * when the cookie holds a supported one, otherwise Latvian. Browser
 * `Accept-Language` is deliberately ignored so first visits (and crawlers,
 * which send no cookies) always land on the Latvian site.
 */
export function preferredLocale(cookieValue: string | undefined | null): Locale {
  return cookieValue && isLocale(cookieValue) ? cookieValue : routing.defaultLocale;
}
