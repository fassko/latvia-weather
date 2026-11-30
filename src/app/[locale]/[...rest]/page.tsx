import { notFound } from "next/navigation";

/**
 * Catch-all for unknown paths under a locale (e.g. `/lv/nope`), so they render
 * the localized `[locale]/not-found` page inside the locale layout instead of
 * falling through to the bare root 404.
 */
export default function CatchAllPage() {
  notFound();
}
