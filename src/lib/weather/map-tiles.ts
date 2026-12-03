/**
 * Basemap tile URLs for the weather map.
 *
 * Default: OpenStreetMap France raster tiles — classic OSM colors, no API key,
 * and tiles available at high zoom (unlike Esri Gray Canvas “Map data not yet
 * available”). Dark mode reuses the same light tiles with a CSS invert filter.
 *
 * When `NEXT_PUBLIC_CARTO_API_KEY` is set, prefer CARTO Voyager (same colorful
 * look; free key from https://carto.com/basemaps/apikey/).
 *
 * Optional escape hatch: `NEXT_PUBLIC_MAP_TILE_URL` (+ optional
 * `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION`).
 */

export type MapTheme = "light" | "dark";

/** Community OSM raster tiles — classic colors, high zoom, no API key. */
export const OSM_FRANCE_TILE_URL =
  "https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png";

export const CARTO_VOYAGER_TILE_URL =
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

export const CARTO_DARK_TILE_URL =
  "https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png";

export const OSM_FRANCE_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://www.openstreetmap.fr/">OSM France</a>';

export const CARTO_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

export type MapTileProvider = "osm-fr" | "carto" | "custom";

export type MapTileConfig = {
  url: string;
  attribution: string;
  provider: MapTileProvider;
  /** True when the tiles are light-only and dark mode must CSS-invert them. */
  invertInDark: boolean;
};

type TileEnv = {
  NEXT_PUBLIC_CARTO_API_KEY?: string;
  NEXT_PUBLIC_MAP_TILE_URL?: string;
  NEXT_PUBLIC_MAP_TILE_ATTRIBUTION?: string;
  [key: string]: string | undefined;
};

function trimEnv(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Next only inlines literal `process.env.NEXT_PUBLIC_*` reads into client
 * bundles, so list each one here instead of passing `process.env` around.
 */
const PUBLIC_TILE_ENV: TileEnv = {
  NEXT_PUBLIC_CARTO_API_KEY: process.env.NEXT_PUBLIC_CARTO_API_KEY,
  NEXT_PUBLIC_MAP_TILE_URL: process.env.NEXT_PUBLIC_MAP_TILE_URL,
  NEXT_PUBLIC_MAP_TILE_ATTRIBUTION: process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION,
};

/** Resolve the basemap tile layer from public env (build-time for Next). */
export function resolveMapTiles(
  theme: MapTheme = "light",
  env: TileEnv = PUBLIC_TILE_ENV,
): MapTileConfig {
  const customUrl = trimEnv(env.NEXT_PUBLIC_MAP_TILE_URL);
  if (customUrl) {
    return {
      url: customUrl,
      attribution:
        trimEnv(env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION) ??
        OSM_FRANCE_TILE_ATTRIBUTION,
      provider: "custom",
      invertInDark: true,
    };
  }

  const cartoKey = trimEnv(env.NEXT_PUBLIC_CARTO_API_KEY);
  if (cartoKey) {
    const base = theme === "dark" ? CARTO_DARK_TILE_URL : CARTO_VOYAGER_TILE_URL;
    return {
      url: `${base}?key=${encodeURIComponent(cartoKey)}`,
      attribution: CARTO_TILE_ATTRIBUTION,
      provider: "carto",
      invertInDark: false,
    };
  }

  return {
    url: OSM_FRANCE_TILE_URL,
    attribution: OSM_FRANCE_TILE_ATTRIBUTION,
    provider: "osm-fr",
    invertInDark: true,
  };
}
