import { locationSlug } from "@/lib/site";
import { DEFAULT_LOCATION_ID } from "@/lib/weather/locations";

/** Locale-less forecast path for next-intl `Link` / `router.push`. */
export function forecastPath(locationId: string, locationName?: string): string {
  if (locationId === DEFAULT_LOCATION_ID) return "/";
  return `/punkts/${encodeURIComponent(locationName ? locationSlug(locationName) : locationId)}`;
}
