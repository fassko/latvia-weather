"use client";

import { useTranslations } from "next-intl";
import { toggleFavoriteLocationId } from "@/lib/weather/favorite-location-ids";
import { useFavoriteLocationIds } from "@/lib/weather/use-favorite-location-ids";

interface FavoriteToggleButtonProps {
  locationId: string;
  locationName: string;
}

/** Header star, as in the mobile apps: saves or forgets the place on screen. */
export function FavoriteToggleButton({ locationId, locationName }: FavoriteToggleButtonProps) {
  const t = useTranslations("location");
  const isFavorite = useFavoriteLocationIds().includes(locationId);
  const label = isFavorite
    ? t("removeFavoriteNamed", { name: locationName })
    : t("addFavoriteNamed", { name: locationName });

  return (
    <button
      type="button"
      aria-pressed={isFavorite}
      aria-label={label}
      title={label}
      onClick={() => toggleFavoriteLocationId(locationId)}
      className={`inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-lg border shadow-sm transition-colors sm:min-h-9 sm:min-w-9 ${
        isFavorite
          ? "border-amber-300 bg-amber-50 text-amber-500 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-900/50"
          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
      }`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill={isFavorite ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      >
        <path d="m12 3.5 2.6 5.27 5.82.85-4.21 4.1.99 5.79L12 16.77l-5.2 2.74.99-5.79-4.21-4.1 5.82-.85L12 3.5Z" />
      </svg>
    </button>
  );
}
