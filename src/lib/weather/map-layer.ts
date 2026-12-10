/**
 * The map's weather layers. Conditions is the default and isn't written to the URL: each place's weather emoji
 * and temperature for the hour shown, with no colour wash; "temperature" adds the colour wash; "none" is the plain map with
 * only dots for the places; "snow" is snow depth on the ground; "radar" is observed precipitation radar with dots for the places; "roads" is road weather
 * stations and traffic cameras from Latvijas Valsts ceļi with dots for the places.
 */
export const MAP_LAYERS = ["conditions", "temperature", "wind", "rain", "snow", "radar", "roads", "none"] as const;

export type MapLayer = (typeof MAP_LAYERS)[number];

export const DEFAULT_MAP_LAYER: MapLayer = "conditions";
export const MAP_LAYER_QUERY_KEY = "layer";

/** Layer from a `?layer=` value; anything unknown is the default (conditions). */
export function parseMapLayer(value: string | string[] | null | undefined): MapLayer {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "temperature" || raw === "wind" || raw === "rain" || raw === "snow" || raw === "radar" || raw === "roads" || raw === "none"
    ? raw
    : DEFAULT_MAP_LAYER;
}

/** `search` (e.g. `?alarms=0`) with the layer set, or removed for the default layer. */
export function mapLayerSearch(search: string, layer: MapLayer): string {
  const params = new URLSearchParams(search);
  if (layer === DEFAULT_MAP_LAYER) params.delete(MAP_LAYER_QUERY_KEY);
  else params.set(MAP_LAYER_QUERY_KEY, layer);
  const query = params.toString();
  return query ? `?${query}` : "";
}
