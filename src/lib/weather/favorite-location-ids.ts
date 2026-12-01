/** Client-side favorite location IDs (localStorage) with stable snapshots for useSyncExternalStore. */

export const FAVORITE_LOCATION_STORAGE_KEY = "latvia-weather-favorite-locations";
export const FAVORITE_LOCATION_CHANGE_EVENT = "lw-favorites-changed";

const EMPTY_FAVORITE_IDS: string[] = [];

let cachedFavoriteRaw: string | null = null;
let cachedFavoriteIds: string[] = EMPTY_FAVORITE_IDS;

/**
 * Parse + cache favorite IDs.
 * Returning a new array on every read breaks useSyncExternalStore (React #185).
 */
export function readFavoriteLocationIds(
  getRaw: () => string | null = defaultGetRaw,
): string[] {
  try {
    const raw = getRaw() ?? "[]";
    if (raw === cachedFavoriteRaw) return cachedFavoriteIds;
    const parsed = JSON.parse(raw);
    const next = Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : EMPTY_FAVORITE_IDS;
    cachedFavoriteRaw = raw;
    cachedFavoriteIds = next.length === 0 ? EMPTY_FAVORITE_IDS : next;
    return cachedFavoriteIds;
  } catch {
    cachedFavoriteRaw = null;
    cachedFavoriteIds = EMPTY_FAVORITE_IDS;
    return EMPTY_FAVORITE_IDS;
  }
}

function defaultGetRaw(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(FAVORITE_LOCATION_STORAGE_KEY);
}

export function getEmptyFavoriteLocationIds(): string[] {
  return EMPTY_FAVORITE_IDS;
}

/** Test helper: reset module cache between cases. */
export function resetFavoriteLocationIdsCacheForTests(): void {
  cachedFavoriteRaw = null;
  cachedFavoriteIds = EMPTY_FAVORITE_IDS;
}

export function subscribeFavoriteLocationIds(notify: () => void): () => void {
  window.addEventListener("storage", notify);
  window.addEventListener(FAVORITE_LOCATION_CHANGE_EVENT, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(FAVORITE_LOCATION_CHANGE_EVENT, notify);
  };
}

export function notifyFavoriteLocationIdsChanged(): void {
  window.dispatchEvent(new Event(FAVORITE_LOCATION_CHANGE_EVENT));
}

/** Same cap as the mobile apps keep the rail and page dots readable. */
export const MAX_FAVORITE_LOCATIONS = 10;

/** Pure: add (to the end, like the apps) or remove one ID. */
export function toggleFavoriteId(
  ids: readonly string[],
  id: string,
  max: number = MAX_FAVORITE_LOCATIONS,
): string[] {
  if (ids.includes(id)) return ids.filter((favoriteId) => favoriteId !== id);
  return [...ids, id].slice(-max);
}

export interface FavoriteNeighbors {
  /** Position of the current location in the favorites, or -1 when it is not one. */
  index: number;
  previousId: string | null;
  nextId: string | null;
}

/** Neighbors for swiping between saved places (no wrap-around, like page dots). */
export function getFavoriteNeighbors(
  ids: readonly string[],
  currentId: string,
): FavoriteNeighbors {
  const index = ids.indexOf(currentId);
  // Swiping only pages through saved places, so an off-list page has no neighbors.
  if (index === -1) return { index, previousId: null, nextId: null };
  return {
    index,
    previousId: index > 0 ? ids[index - 1] : null,
    nextId: index < ids.length - 1 ? ids[index + 1] : null,
  };
}

export function writeFavoriteLocationIds(ids: readonly string[]): void {
  try {
    localStorage.setItem(FAVORITE_LOCATION_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Private mode / blocked storage: the toggle simply does not persist.
  }
  notifyFavoriteLocationIdsChanged();
}

export function toggleFavoriteLocationId(id: string): void {
  writeFavoriteLocationIds(toggleFavoriteId(readFavoriteLocationIds(), id));
}

export function removeFavoriteLocationId(id: string): void {
  const current = readFavoriteLocationIds();
  if (!current.includes(id)) return;
  writeFavoriteLocationIds(current.filter((favoriteId) => favoriteId !== id));
}
