import { routing } from "@/i18n/routing";

/**
 * Unprefixed page paths that next-intl redirects to the default locale
 * (kept in sync with the matcher in `src/proxy.ts`).
 */
const REDIRECTED_UNPREFIXED_PAGE = /^\/(?:apps|map|about|privacy|terms|punkts(?:\/.*)?)\/?$/;

/**
 * Whether an unprefixed, unknown path (e.g. `/ronda`) should be rewritten into
 * the default locale tree so it renders the localized 404 page instead of the
 * bare root fallback. The URL stays the same; the response is still a 404.
 */
export function shouldRewriteUnprefixedToNotFound(pathname: string): boolean {
  if (pathname === "/" || pathname === "") return false;
  const firstSegment = pathname.split("/")[1] ?? "";
  if ((routing.locales as readonly string[]).includes(firstSegment)) return false;
  return !REDIRECTED_UNPREFIXED_PAGE.test(pathname);
}
