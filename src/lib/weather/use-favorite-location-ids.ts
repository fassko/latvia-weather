"use client";

import { useSyncExternalStore } from "react";
import {
  getEmptyFavoriteLocationIds,
  readFavoriteLocationIds,
  subscribeFavoriteLocationIds,
} from "@/lib/weather/favorite-location-ids";

export function useFavoriteLocationIds(): string[] {
  return useSyncExternalStore(
    subscribeFavoriteLocationIds,
    readFavoriteLocationIds,
    getEmptyFavoriteLocationIds,
  );
}
