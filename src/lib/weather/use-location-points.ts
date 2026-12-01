"use client";

import { useEffect, useState } from "react";
import type { WeatherLocationPoint } from "@/lib/weather/types";

let pending: Promise<WeatherLocationPoint[]> | null = null;

/** One shared `/api/locations` request per page view; failures can retry. */
function loadLocationPoints(): Promise<WeatherLocationPoint[]> {
  pending ??= fetch("/api/locations")
    .then((response) => {
      if (!response.ok) throw new Error("Failed to load locations");
      return response.json() as Promise<WeatherLocationPoint[]>;
    })
    .catch((error: unknown) => {
      pending = null;
      throw error;
    });
  return pending;
}

/** Current conditions for every place, fetched only once `enabled` turns true. */
export function useLocationPoints(enabled: boolean): WeatherLocationPoint[] | null {
  const [locations, setLocations] = useState<WeatherLocationPoint[] | null>(null);

  useEffect(() => {
    if (!enabled || locations) return;
    let cancelled = false;
    loadLocationPoints()
      .then((data) => {
        if (!cancelled) setLocations(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [enabled, locations]);

  return locations;
}
