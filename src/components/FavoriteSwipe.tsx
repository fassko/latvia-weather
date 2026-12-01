"use client";

import { useRef, type ReactNode, type TouchEvent } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { getFavoriteNeighbors } from "@/lib/weather/favorite-location-ids";
import { forecastPath } from "@/lib/weather/forecast-path";
import { setLocationCookie } from "@/lib/weather/location-cookie";
import { useFavoriteLocationIds } from "@/lib/weather/use-favorite-location-ids";
import { useLocationPoints } from "@/lib/weather/use-location-points";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/** Horizontal travel (px) that commits a swipe. */
const SWIPE_THRESHOLD = 60;

interface FavoriteSwipeProps {
  locationId: string;
  children: ReactNode;
}

function useFavoritePaths(locationId: string) {
  const favoriteIds = useFavoriteLocationIds();
  const pageable = favoriteIds.length > 1 && favoriteIds.includes(locationId);
  const locations = useLocationPoints(pageable);
  const nameById = new Map(locations?.map((location) => [location.id, location.name]));
  const pathFor = (id: string) => forecastPath(id, nameById.get(id));
  return { favoriteIds, pageable, nameById, pathFor };
}

/** Swipe the hero left/right to page through saved places, like the mobile apps. */
export function FavoriteSwipe({ locationId, children }: FavoriteSwipeProps) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { favoriteIds, pageable, pathFor } = useFavoritePaths(locationId);
  const containerRef = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number; horizontal: boolean | null } | null>(null);

  const { previousId, nextId } = getFavoriteNeighbors(favoriteIds, locationId);

  function setOffset(px: number) {
    const node = containerRef.current;
    if (!node || reducedMotion) return;
    node.style.transform = px === 0 ? "" : `translateX(${px}px)`;
    node.style.transition = px === 0 ? "transform 180ms ease-out" : "none";
  }

  function onTouchStart(event: TouchEvent) {
    if (!pageable || event.touches.length !== 1) return;
    const touch = event.touches[0];
    start.current = { x: touch.clientX, y: touch.clientY, horizontal: null };
  }

  function onTouchMove(event: TouchEvent) {
    const origin = start.current;
    if (!origin) return;
    const touch = event.touches[0];
    const dx = touch.clientX - origin.x;
    const dy = touch.clientY - origin.y;
    if (origin.horizontal === null && Math.hypot(dx, dy) > 10) {
      origin.horizontal = Math.abs(dx) > Math.abs(dy) * 1.5;
    }
    if (!origin.horizontal) return;
    const target = dx < 0 ? nextId : previousId;
    // Rubber-band against the ends of the list.
    setOffset(dx * (target ? 0.4 : 0.12));
  }

  function onTouchEnd(event: TouchEvent) {
    const origin = start.current;
    start.current = null;
    setOffset(0);
    if (!origin?.horizontal) return;
    const dx = event.changedTouches[0].clientX - origin.x;
    if (Math.abs(dx) < SWIPE_THRESHOLD) return;
    const target = dx < 0 ? nextId : previousId;
    if (!target) return;
    setLocationCookie(target);
    router.push(pathFor(target));
  }

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={() => {
        start.current = null;
        setOffset(0);
      }}
      className="overflow-hidden"
    >
      <div ref={containerRef}>{children}</div>
    </div>
  );
}

/** Page dots under the hero: one per saved place, the current one highlighted. */
export function FavoritePageDots({ locationId }: { locationId: string }) {
  const t = useTranslations("location");
  const { favoriteIds, pageable, nameById, pathFor } = useFavoritePaths(locationId);

  if (!pageable) return null;

  return (
    <nav
      aria-label={t("favorites")}
      className="pointer-events-none absolute inset-x-0 bottom-1.5 flex justify-center"
    >
      <ul className="pointer-events-auto flex items-center">
        {favoriteIds.map((id) => {
          const current = id === locationId;
          const name = nameById.get(id);
          return (
            <li key={id}>
              <Link
                href={pathFor(id)}
                onClick={() => setLocationCookie(id)}
                aria-current={current ? "page" : undefined}
                aria-label={name ?? id}
                className="flex h-6 w-4 items-center justify-center"
              >
                <span
                  aria-hidden="true"
                  className={`block h-1.5 w-1.5 rounded-full bg-current transition-opacity ${
                    current ? "opacity-95" : "opacity-40"
                  }`}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
