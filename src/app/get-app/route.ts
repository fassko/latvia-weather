import { routing } from "@/i18n/routing";
import { isLocale } from "@/lib/locale";
import { LOCALE_COOKIE_NAME } from "@/lib/locale-cookie";
import { isAppPromoSource, resolveStoreRedirect } from "@/lib/mobile-app";

/**
 * Desktop visitors (or a scanner that isn't a phone) land on the apps page in
 * their last used site language, else their browser language.
 */
function pickLocale(request: Request): string {
  const cookieLocale = request.headers
    .get("cookie")
    ?.match(new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE_NAME}=([^;]+)`))?.[1];
  if (cookieLocale && isLocale(cookieLocale)) return cookieLocale;

  const acceptLanguage = request.headers.get("accept-language");
  for (const part of acceptLanguage?.split(",") ?? []) {
    const language = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(language)) return language;
  }
  return routing.defaultLocale;
}

/**
 * One link for QR codes and shares: phones go straight to their store,
 * everything else to /{locale}/apps. `?src=` tags the placement for store
 * campaign analytics.
 */
export function GET(request: Request) {
  const url = new URL(request.url);
  const rawSource = url.searchParams.get("src");
  const source = isAppPromoSource(rawSource) ? rawSource : undefined;
  const userAgent = request.headers.get("user-agent") ?? "";

  const store = resolveStoreRedirect(userAgent, source);
  const lang = url.searchParams.get("lang");
  const destination =
    store ??
    new URL(`/${lang && isLocale(lang) ? lang : pickLocale(request)}/apps`, url).toString();

  return new Response(null, {
    status: 302,
    headers: {
      Location: destination,
      // The target depends on the device, so shared caches must not reuse it.
      "Cache-Control": "private, no-store",
      Vary: "User-Agent, Accept-Language, Cookie",
      "X-Robots-Tag": "noindex",
    },
  });
}
