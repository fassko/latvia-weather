"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { removeFavoriteLocationId } from "@/lib/weather/favorite-location-ids";
import { filterLocationsByFavoriteIds } from "@/lib/weather/filter-favorite-locations";
import { forecastPath } from "@/lib/weather/forecast-path";
import { setLocationCookie } from "@/lib/weather/location-cookie";
import { formatMapTemperature } from "@/lib/weather/map-temp";
import { getConditionEmoji, getConditionKey } from "@/lib/weather/parse";
import { useFavoriteLocationIds } from "@/lib/weather/use-favorite-location-ids";
import { useLocationPoints } from "@/lib/weather/use-location-points";

interface FavoritesRailProps {
  currentLocationId: string;
}

/** Chips for the other saved places (temperature, name, remove), as in the mobile apps. */
export function FavoritesRail({ currentLocationId }: FavoritesRailProps) {
  const t = useTranslations("location");
  const tConditions = useTranslations("conditions");
  const favoriteIds = useFavoriteLocationIds();
  const otherIds = favoriteIds.filter((id) => id !== currentLocationId);
  const locations = useLocationPoints(otherIds.length > 0);

  if (otherIds.length === 0 || !locations) return null;

  const favorites = filterLocationsByFavoriteIds(locations, otherIds);
  if (favorites.length === 0) return null;

  return (
    <nav aria-label={t("favorites")} className="favorites-rail -mx-4 -mt-2 min-w-0 sm:-mx-6">
      <ul className="favorites-rail__track">
        {favorites.map((location) => {
          const temperature = formatMapTemperature(location.temperature);
          const condition = tConditions(getConditionKey(location.iconCode));

          return (
            <li key={location.id} className="shrink-0">
              <div className="favorites-rail__chip">
                <Link
                  href={forecastPath(location.id, location.name)}
                  onClick={() => setLocationCookie(location.id)}
                  aria-label={t("favoriteChip", {
                    name: location.name,
                    temperature,
                    condition,
                  })}
                  className="favorites-rail__link"
                >
                  <span aria-hidden="true" className="favorites-rail__emoji">
                    {getConditionEmoji(location.iconCode)}
                  </span>
                  <span aria-hidden="true" className="tabular-nums">
                    {temperature}
                  </span>
                  <span aria-hidden="true">{location.name}</span>
                </Link>
                <button
                  type="button"
                  aria-label={t("removeFavoriteNamed", { name: location.name })}
                  className="favorites-rail__remove"
                  onClick={() => removeFavoriteLocationId(location.id)}
                >
                  <span aria-hidden="true" className="favorites-rail__remove-hit" />
                  <svg
                    aria-hidden="true"
                    className="h-3 w-3"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
