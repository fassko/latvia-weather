import { cache } from "react";
import { locationIdFromSlug, locationSlug } from "@/lib/site";
import { getLocationPoints } from "@/lib/weather/fetch";
import { isValidLocationId } from "@/lib/weather/locations";

/** Resolves a `/punkts/<segment>` path segment to a location ID, once per request. */
export const getLocationId = cache(async (punkts: string): Promise<string | undefined> => {
  // Accept existing ID and hybrid URLs so they can be permanently redirected
  // to the concise name-only canonical URL.
  const legacyLocationId = locationIdFromSlug(punkts);
  if (legacyLocationId && isValidLocationId(legacyLocationId)) return legacyLocationId;

  const matches = (await getLocationPoints()).filter(
    (location) => locationSlug(location.name) === punkts,
  );

  // Never silently choose the wrong forecast if the upstream source contains
  // two locations that normalize to the same readable path.
  return matches.length === 1 ? matches[0].id : undefined;
});
