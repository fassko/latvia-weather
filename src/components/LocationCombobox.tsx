"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "@/i18n/navigation";
import { findNearestLocation } from "@/lib/weather/coordinates";
import { getBrowserPosition } from "@/lib/weather/geolocation";
import {
  compareLocationsBySearchRank,
  normalizeForLocationSearch,
} from "@/lib/weather/location-search";
import { setLocationCookie } from "@/lib/weather/location-cookie";
import { DEFAULT_LOCATION_ID } from "@/lib/weather/locations";
import { locationSlug } from "@/lib/site";
import { getConditionEmoji } from "@/lib/weather/parse";
import type { WeatherLocationPoint } from "@/lib/weather/types";
import {
  FAVORITE_LOCATION_STORAGE_KEY,
  notifyFavoriteLocationIdsChanged,
} from "@/lib/weather/favorite-location-ids";

interface LocationComboboxProps {
  selectedId: string;
  selectedName: string;
}

const RECENT_LOCATION_STORAGE_KEY = "latvia-weather-recent-locations";
const MAX_RECENT_LOCATIONS = 5;
const MAX_FAVORITE_LOCATIONS = 5;

function getStoredLocationIds(key: string): string[] {
  if (typeof window === "undefined") return [];

  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

export function LocationCombobox({ selectedId, selectedName }: LocationComboboxProps) {
  const router = useRouter();
  const t = useTranslations("location");
  const listboxId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [panelPosition, setPanelPosition] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const [query, setQuery] = useState("");
  const [locations, setLocations] = useState<WeatherLocationPoint[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [geoStatus, setGeoStatus] = useState<"idle" | "loading" | "error">("idle");
  const [highlightIndex, setHighlightIndex] = useState(0);
  const [recentLocationIds, setRecentLocationIds] = useState<string[]>(
    () => getStoredLocationIds(RECENT_LOCATION_STORAGE_KEY),
  );
  const [favoriteLocationIds, setFavoriteLocationIds] = useState<string[]>(
    () => getStoredLocationIds(FAVORITE_LOCATION_STORAGE_KEY),
  );

  const loadLocations = useCallback(async () => {
    if (locations !== null || loading) return;

    setLoading(true);
    setError(false);

    try {
      const response = await fetch("/api/locations", { cache: "no-store" });
      if (!response.ok) throw new Error("Failed to load locations");
      const data = (await response.json()) as WeatherLocationPoint[];
      setLocations(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [locations, loading]);

  const getLocations = useCallback(async () => {
    if (locations !== null) return locations;

    const response = await fetch("/api/locations", { cache: "no-store" });
    if (!response.ok) throw new Error("Failed to load locations");
    const data = (await response.json()) as WeatherLocationPoint[];
    setLocations(data);
    return data;
  }, [locations]);

  const normalizedQuery = normalizeForLocationSearch(query.trim());
  const allLocations = locations ?? [];
  const favoriteLocationIdSet = new Set(favoriteLocationIds);
  const favoriteLocations =
    normalizedQuery.length === 0
      ? favoriteLocationIds
          .map((id) => allLocations.find((location) => location.id === id))
          .filter((location): location is WeatherLocationPoint => Boolean(location))
      : [];
  const recentLocations =
    normalizedQuery.length === 0
      ? recentLocationIds
          .filter((id) => !favoriteLocationIdSet.has(id))
          .map((id) => allLocations.find((location) => location.id === id))
          .filter((location): location is WeatherLocationPoint => Boolean(location))
      : [];
  const recentLocationIdSet = new Set(recentLocations.map((location) => location.id));
  const filtered = allLocations
    .filter((location) => {
      const haystack = normalizeForLocationSearch(`${location.name} ${location.region}`);
      if (!haystack.includes(normalizedQuery)) return false;
      if (normalizedQuery.length > 0) return true;
      return (
        !favoriteLocationIdSet.has(location.id) && !recentLocationIdSet.has(location.id)
      );
    })
    .sort((a, b) =>
      normalizedQuery.length > 0
        ? compareLocationsBySearchRank(a, b, query)
        : a.name.localeCompare(b.name, "lv"),
    );
  const optionLocations =
    normalizedQuery.length > 0
      ? filtered
      : [...favoriteLocations, ...recentLocations, ...filtered];

  function rememberRecentLocation(nextId: string) {
    setRecentLocationIds((current) => {
      const next = [nextId, ...current.filter((id) => id !== nextId)].slice(
        0,
        MAX_RECENT_LOCATIONS,
      );
      localStorage.setItem(RECENT_LOCATION_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }

  function toggleFavorite(nextId: string) {
    setFavoriteLocationIds((current) => {
      const isFavorite = current.includes(nextId);
      const next = isFavorite
        ? current.filter((id) => id !== nextId)
        : [nextId, ...current.filter((id) => id !== nextId)].slice(0, MAX_FAVORITE_LOCATIONS);
      localStorage.setItem(FAVORITE_LOCATION_STORAGE_KEY, JSON.stringify(next));
      notifyFavoriteLocationIdsChanged();
      return next;
    });
  }

  function selectLocation(nextLocation: Pick<WeatherLocationPoint, "id" | "name">) {
    const { id: nextId, name: nextName } = nextLocation;
    rememberRecentLocation(nextId);

    if (nextId === selectedId) {
      setOpen(false);
      setQuery("");
      return;
    }

    setLocationCookie(nextId);
    const url =
      nextId === DEFAULT_LOCATION_ID
        ? "/"
        : `/punkts/${encodeURIComponent(locationSlug(nextName))}`;
    router.push(url);
    setOpen(false);
    setQuery("");
  }

  async function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setGeoStatus("error");
      return;
    }

    setGeoStatus("loading");
    setError(false);

    try {
      const [availableLocations, position] = await Promise.all([
        getLocations(),
        getBrowserPosition(),
      ]);
      const nearest = findNearestLocation(
        { lat: position.coords.latitude, lon: position.coords.longitude },
        availableLocations,
      );

      if (!nearest) throw new Error("No locations available");

      setGeoStatus("idle");
      selectLocation(nearest);
    } catch {
      setGeoStatus("error");
    }
  }

  const updatePanelPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const margin = 12;
    const viewport = window.visualViewport;
    const viewportWidth = viewport?.width ?? window.innerWidth;
    const viewportHeight = viewport?.height ?? window.innerHeight;
    const viewportOffsetTop = viewport?.offsetTop ?? 0;
    const available = viewportWidth - margin * 2;
    const isDesktop = window.matchMedia("(min-width: 768px)").matches;
    const width = isDesktop ? Math.min(448, available) : available;
    const left = isDesktop
      ? Math.min(Math.max(rect.left, margin), viewportWidth - margin - width)
      : margin;
    const top = Math.max(rect.bottom + 8, viewportOffsetTop + 8);
    const maxHeight = Math.max(
      160,
      Math.min(
        isDesktop ? 288 : 420,
        viewportOffsetTop + viewportHeight - top - margin,
      ),
    );

    setPanelPosition({
      top,
      left,
      width,
      maxHeight,
    });
  }, []);

  function handleOpen() {
    setOpen(true);
    setHighlightIndex(0);
    updatePanelPosition();
    void loadLocations();
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (containerRef.current?.contains(target) || panelRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
      setQuery("");
    }

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    updatePanelPosition();
    window.addEventListener("resize", updatePanelPosition);
    window.addEventListener("scroll", updatePanelPosition, true);
    window.visualViewport?.addEventListener("resize", updatePanelPosition);
    window.visualViewport?.addEventListener("scroll", updatePanelPosition);

    return () => {
      window.removeEventListener("resize", updatePanelPosition);
      window.removeEventListener("scroll", updatePanelPosition, true);
      window.visualViewport?.removeEventListener("resize", updatePanelPosition);
      window.visualViewport?.removeEventListener("scroll", updatePanelPosition);
    };
  }, [open, updatePanelPosition]);

  useEffect(() => {
    if (!open) return;

    listboxRef.current
      ?.querySelector(`[data-option-index="${highlightIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [highlightIndex, open]);

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      setQuery("");
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightIndex((index) => Math.min(index + 1, Math.max(optionLocations.length - 1, 0)));
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightIndex((index) => Math.max(index - 1, 0));
      return;
    }

    if (event.key === "Enter" && optionLocations[highlightIndex]) {
      event.preventDefault();
      selectLocation(optionLocations[highlightIndex]);
    }
  }

  function renderLocationOption(location: WeatherLocationPoint, index: number) {
    const isFavorite = favoriteLocationIdSet.has(location.id);

    return (
      <li
        key={location.id}
        role="option"
        aria-selected={location.id === selectedId}
        data-option-index={index}
      >
        <div
          className={`flex w-full items-center gap-1 transition ${
            index === highlightIndex
              ? "bg-sky-100 text-slate-900 dark:bg-sky-950 dark:text-slate-100"
              : "text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
          } ${location.id === selectedId ? "font-semibold" : ""}`}
        >
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              toggleFavorite(location.id);
            }}
            aria-label={isFavorite ? t("removeFavorite") : t("addFavorite")}
            className={`shrink-0 px-2 py-2.5 transition ${
              isFavorite
                ? "text-amber-500 hover:text-amber-600 dark:text-amber-400"
                : "text-slate-300 hover:text-amber-500 dark:text-slate-600"
            }`}
          >
            <StarIcon filled={isFavorite} />
          </button>
          <button
            type="button"
            onClick={() => selectLocation(location)}
            onMouseEnter={() => setHighlightIndex(index)}
            className="flex min-w-0 flex-1 items-center justify-between gap-3 py-2.5 pr-4 text-left text-sm"
          >
            <span>
              <span className="block font-medium">{location.name}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {location.region}
              </span>
            </span>
            <span className="shrink-0 tabular-nums text-slate-600 dark:text-slate-400">
              {Math.round(location.temperature)}°C {getConditionEmoji(location.iconCode)}
            </span>
          </button>
        </div>
      </li>
    );
  }

  return (
    <div ref={containerRef} className="relative w-fit max-w-full min-w-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpen}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={selectedName}
        className="flex min-h-11 max-w-full min-w-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 py-2 pr-2 pl-3 text-left shadow-sm backdrop-blur transition hover:border-sky-300 hover:bg-white focus:ring-2 focus:ring-sky-500/25 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-sky-600 dark:hover:bg-slate-800"
      >
        <PinIcon />
        <span className="min-w-0 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
          {selectedName}
        </span>
        <span className="hidden shrink-0 text-sm text-slate-400 dark:text-slate-500 lg:inline">
          {t("country")}
        </span>
        <ChevronIcon />
      </button>
      {open && panelPosition
        ? createPortal(
            <>
          <button
            type="button"
            aria-label={t("select")}
            className="fixed inset-0 z-[60] bg-slate-950/40 md:bg-transparent"
            onClick={() => {
              setOpen(false);
              setQuery("");
            }}
          />
          <div
            ref={panelRef}
            className="fixed z-[70] flex flex-col overflow-hidden rounded-xl border border-sky-300 bg-white shadow-2xl dark:border-sky-600 dark:bg-slate-900"
            style={{
              top: panelPosition.top,
              left: panelPosition.left,
              width: panelPosition.width,
              maxHeight: panelPosition.maxHeight,
            }}
          >
            <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-3 dark:border-slate-700">
              <SearchIcon />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setHighlightIndex(0);
                }}
                onKeyDown={onInputKeyDown}
                placeholder={t("searchPlaceholder")}
                aria-controls={listboxId}
                aria-expanded={open}
                aria-autocomplete="list"
                role="combobox"
                className="w-full bg-transparent text-base text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
            <ul
              ref={listboxRef}
              id={listboxId}
              role="listbox"
              aria-label={t("select")}
              className="min-h-0 flex-1 overflow-y-auto py-1"
            >
            <li className="border-b border-slate-100 px-2 pb-1 dark:border-slate-800">
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={geoStatus === "loading"}
                className="w-full rounded-lg px-2 py-2 text-left text-sm font-medium text-sky-700 hover:bg-sky-50 disabled:cursor-wait disabled:text-slate-400 dark:text-sky-300 dark:hover:bg-slate-800"
              >
                {geoStatus === "loading" ? t("locating") : t("useCurrent")}
              </button>
              {geoStatus === "error" && (
                <p className="px-2 pb-2 text-xs text-red-600 dark:text-red-400">
                  {t("locationError")}
                </p>
              )}
            </li>
            {loading && (
              <li className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                {t("loading")}
              </li>
            )}
            {error && (
              <li className="px-4 py-3 text-sm text-red-600 dark:text-red-400">
                {t("loadError")}
              </li>
            )}
            {!loading && !error && optionLocations.length === 0 && (
              <li className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                {t("noResults")}
              </li>
            )}
            {favoriteLocations.length > 0 ? (
              <li
                role="presentation"
                className="px-4 pt-2 pb-1 text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500"
              >
                {t("favorites")}
              </li>
            ) : null}
            {favoriteLocations.map((location, index) => renderLocationOption(location, index))}
            {favoriteLocations.length > 0 && (recentLocations.length > 0 || filtered.length > 0) ? (
              <li
                role="presentation"
                className="border-t border-slate-100 dark:border-slate-800"
              />
            ) : null}
            {recentLocations.length > 0 ? (
              <li
                role="presentation"
                className="px-4 pt-2 pb-1 text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500"
              >
                {t("recent")}
              </li>
            ) : null}
            {recentLocations.map((location, index) => renderLocationOption(location, index))}
            {recentLocations.length > 0 && filtered.length > 0 ? (
              <li
                role="presentation"
                className="border-t border-slate-100 dark:border-slate-800"
              />
            ) : null}
            {filtered.map((location, index) =>
              renderLocationOption(location, index + favoriteLocations.length + recentLocations.length),
            )}
          </ul>
          </div>
            </>,
            document.body,
          )
        : null}
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      className="h-4 w-4 shrink-0 text-slate-400"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      className="h-4 w-4 shrink-0 text-sky-500 dark:text-sky-400"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M9.69 18.933c.196.072.34.146.395.72.055-.026.199-.048.395-.72C12.72 18.03 16 15.13 16 8A6 6 0 0 0 4 8c0 7.13 3.28 10.03 5.52 10.933ZM10 10.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      className="h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled ? 0 : 1.5}
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 0 0 .95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 0 0-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 0 0-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 0 0-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 0 0 .951-.69l1.07-3.292Z" />
    </svg>
  );
}
