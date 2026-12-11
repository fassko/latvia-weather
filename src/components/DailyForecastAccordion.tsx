"use client";

import { useId, useState, type PointerEvent } from "react";
import { useTranslations } from "next-intl";
import { METRIC_TEXT_CLASS_NAMES } from "@/lib/weather/metric-styles";
import { formatOptionalPercent } from "@/lib/weather/optional-metrics";
import { getConditionEmoji, getWindDirection } from "@/lib/weather/parse";
import { getSunEventsByForecastTime, type SunEvent } from "@/lib/weather/sun-events";
import {
  formatLatviaTime,
  getLatviaDayKey,
  getLatviaWallClock,
} from "@/lib/weather/timezone";
import { formatWindSpeed, type WindUnit } from "@/lib/weather/wind-units";
import type { HourlyForecast } from "@/lib/weather/types";

export interface SerializableHourlyForecast extends Omit<HourlyForecast, "time"> {
  time: string;
}

export interface SerializableSunTimes {
  sunrise: string;
  sunset: string;
}

export interface DailyTrendPoint {
  hour: number;
  temperature: number;
  precipitation: number;
  iconCode: string;
}

export interface DailyForecastDayRow {
  dayKey: string;
  weekday: string;
  dateLabel: string;
  weekend: boolean;
  isToday: boolean;
  low: number;
  high: number;
  /** Hour of the Latvia day (0–24) with that hour's temperature and precipitation. */
  trend: DailyTrendPoint[];
  iconCode: string;
  precipMm: number;
  /** Strongest wind of the day in m/s, with the direction it blows from. */
  maxWindSpeed: number;
  maxWindDirection: number;
  rainChance: number | null;
  sunriseLabel: string | null;
  sunsetLabel: string | null;
  forecasts: SerializableHourlyForecast[];
  sunTimes: SerializableSunTimes | null;
}

interface DailyForecastAccordionProps {
  title: string;
  days: DailyForecastDayRow[];
  windUnit: WindUnit;
  /** ISO timestamp; hours before this are faded for "today". */
  fadedBeforeIso: string | null;
}

/**
 * Summary rows only on first paint. Hourly day tables mount when a day is
 * expanded so the initial DOM stays far below the ~2k-node budget.
 */
export function DailyForecastAccordion({
  title,
  days,
  windUnit,
  fadedBeforeIso,
}: DailyForecastAccordionProps) {
  const t = useTranslations("dailyList");
  const tWind = useTranslations("wind");
  const [openDayKeys, setOpenDayKeys] = useState<string[]>([]);
  const fadedBefore = fadedBeforeIso ? new Date(fadedBeforeIso) : undefined;
  // One scale for every day, so a warmer or wetter day reads that way next to the others.
  const trendTemperatures = days.flatMap((day) => [
    day.low,
    day.high,
    ...day.trend.map((point) => point.temperature),
  ]);
  const rangeLow = Math.min(...trendTemperatures);
  const rangeHigh = Math.max(...trendTemperatures);
  const precipitationPeak = Math.max(
    1,
    ...days.flatMap((day) => day.trend.map((point) => point.precipitation)),
  );

  function toggleDay(dayKey: string) {
    setOpenDayKeys((prev) =>
      prev.includes(dayKey) ? prev.filter((key) => key !== dayKey) : [...prev, dayKey],
    );
  }

  return (
    <section
      aria-labelledby="daily-heading"
      className="rounded-2xl border border-slate-200/70 bg-white p-2 shadow-sm sm:p-3 dark:border-slate-800 dark:bg-slate-900"
    >
      <h2
        id="daily-heading"
        className="px-3 pt-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
      >
        {title}
      </h2>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {days.map((day) => {
          const isOpen = openDayKeys.includes(day.dayKey);

          return (
            <li key={day.dayKey}>
              <div className="group">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleDay(day.dayKey)}
                  className="flex w-full cursor-pointer list-none items-center gap-3 rounded-xl px-3 py-4 text-left transition-colors hover:bg-slate-50 sm:gap-4 dark:hover:bg-slate-800/60"
                >
                  <ChevronIcon open={isOpen} />
                  <div className="w-14 shrink-0 sm:w-16">
                    <p
                      className={`text-sm font-semibold ${
                        day.weekend
                          ? "text-red-600 dark:text-red-400"
                          : "text-slate-900 dark:text-slate-100"
                      }`}
                    >
                      {day.weekday}
                    </p>
                    <p
                      className={`text-xs ${
                        day.weekend
                          ? "text-red-500/80 dark:text-red-400/70"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {day.dateLabel}
                    </p>
                  </div>

                  <span className="w-7 shrink-0 text-center text-xl" aria-hidden="true">
                    {getConditionEmoji(day.iconCode)}
                  </span>

                  <div className="hidden w-16 shrink-0 items-center gap-1 text-sm text-sky-600 tabular-nums sm:flex dark:text-sky-400">
                    <DropletIcon />
                    {day.precipMm.toFixed(1)}
                  </div>

                  <div className="flex flex-1 items-center gap-2 sm:gap-3">
                    <span className="w-8 shrink-0 text-right text-sm text-slate-400 tabular-nums dark:text-slate-500">
                      {day.low}°C
                    </span>
                    <DailyTrendGraph
                      points={day.trend}
                      rangeLow={rangeLow}
                      rangeHigh={rangeHigh}
                      precipitationPeak={precipitationPeak}
                      fromMidnight={!day.isToday}
                    />
                    <span className="w-8 shrink-0 text-left text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {day.high}°C
                    </span>
                  </div>

                  {/* Rain chance over the day's strongest wind, like the mobile apps. */}
                  <span className="flex w-16 shrink-0 flex-col items-end gap-1.5 text-xs tabular-nums">
                    <span
                      className="flex items-center gap-0.5 text-sky-600 dark:text-sky-400"
                      aria-label={day.rainChance === null ? undefined : t("rainChance", { value: day.rainChance })}
                    >
                      <RainChanceIcon />
                      <span aria-hidden="true">{formatOptionalPercent(day.rainChance)}</span>
                    </span>
                    <span
                      className={`flex items-center gap-1 whitespace-nowrap ${METRIC_TEXT_CLASS_NAMES.wind}`}
                      aria-label={t("maxWind", {
                        speed: formatWindSpeed(day.maxWindSpeed, windUnit, 0),
                        direction: tWind(`directions.${getWindDirection(day.maxWindDirection)}`),
                      })}
                    >
                      <span aria-hidden="true">{formatWindSpeed(day.maxWindSpeed, windUnit, 0)}</span>
                      <WindArrow degrees={day.maxWindDirection} />
                    </span>
                  </span>
                  {day.sunriseLabel && day.sunsetLabel ? (
                    <span className="hidden shrink-0 items-center gap-1.5 text-[11px] font-medium tabular-nums text-amber-700 sm:flex dark:text-amber-300">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-1 dark:bg-amber-950/50">
                        <span aria-hidden="true">☀️</span>
                        {day.sunriseLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-1 dark:bg-amber-950/50">
                        <span aria-hidden="true">🌙</span>
                        {day.sunsetLabel}
                      </span>
                    </span>
                  ) : null}
                </button>

                {isOpen ? (
                  <DayBreakdown
                    forecasts={day.forecasts}
                    sunTimes={day.sunTimes}
                    fadedBefore={day.isToday ? fadedBefore : undefined}
                    windUnit={windUnit}
                    caption={`${day.weekday} ${day.dateLabel}`}
                  />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const TREND_WIDTH = 240;
const TREND_HEIGHT = 40;
const TREND_INSET = 4;
/** Rain stays in the lower part so it reads as a backdrop, not a second chart. */
const TREND_RAIN_SHARE = 0.55;

/**
 * A day's hourly temperature line over its precipitation bars, on a
 * midnight-to-midnight axis so today's partial day lines up with full ones.
 * Mirrors the mini graph in the iOS and Android apps.
 */
function DailyTrendGraph({
  points,
  rangeLow,
  rangeHigh,
  precipitationPeak,
  fromMidnight,
}: {
  points: DailyTrendPoint[];
  rangeLow: number;
  rangeHigh: number;
  precipitationPeak: number;
  /** Draw from midnight; off for today, whose earlier hours are gone. */
  fromMidnight: boolean;
}) {
  const fillId = useId();
  const span = Math.max(1, rangeHigh - rangeLow);
  const x = (hour: number) => Math.min(Math.max(hour / 24, 0), 1) * TREND_WIDTH;
  const y = (temperature: number) =>
    TREND_INSET +
    (1 - (temperature - rangeLow) / span) * (TREND_HEIGHT - TREND_INSET * 2);
  // 3- and 6-hourly days start after midnight and stop before the next one. Hold
  // the first and last readings out to the edges so every full day spans the width.
  const first = points[0];
  const last = points[points.length - 1];
  const drawn =
    points.length > 1
      ? [
          ...(fromMidnight && first.hour > 0 ? [{ ...first, hour: 0 }] : []),
          ...points,
          ...(last.hour < 24 ? [{ ...last, hour: 24 }] : []),
        ]
      : points;
  const coordinates = drawn.map((point) => [x(point.hour), y(point.temperature)] as const);
  const line = coordinates
    .map(([px, py], index) => `${index === 0 ? "M" : "L"}${px.toFixed(1)} ${py.toFixed(1)}`)
    .join("");
  const area =
    coordinates.length > 1
      ? `${line}L${coordinates[coordinates.length - 1][0].toFixed(1)} ${TREND_HEIGHT}L${coordinates[0][0].toFixed(1)} ${TREND_HEIGHT}Z`
      : "";
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const hovered = hoverIndex === null ? null : points[hoverIndex];

  // Mouse only: on touch a tap opens the day, which already lists every hour.
  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || points.length === 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const hour = ((event.clientX - bounds.left) / bounds.width) * 24;
    let nearest = 0;
    points.forEach((point, index) => {
      if (Math.abs(point.hour - hour) < Math.abs(points[nearest].hour - hour)) {
        nearest = index;
      }
    });
    setHoverIndex(nearest);
  }

  const hoverLeft = hovered ? (x(hovered.hour) / TREND_WIDTH) * 100 : 0;
  const hoverTop = hovered ? (y(hovered.temperature) / TREND_HEIGHT) * 100 : 0;
  // Keep the label inside the row at the start and end of the day.
  const labelShift = hoverLeft < 15 ? "0%" : hoverLeft > 85 ? "-100%" : "-50%";

  return (
    <div
      className="relative h-10 w-0 min-w-0 flex-1 sm:h-12"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setHoverIndex(null)}
    >
      <svg
        viewBox={`0 0 ${TREND_WIDTH} ${TREND_HEIGHT}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          {/* User-space units: a flat line has a zero-height bounding box. */}
          <linearGradient
            id={fillId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2="0"
            y2={TREND_HEIGHT}
          >
            <stop offset="0%" stopColor="#f97316" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line
          x1="0"
          y1={TREND_HEIGHT - 0.5}
          x2={TREND_WIDTH}
          y2={TREND_HEIGHT - 0.5}
          className="stroke-slate-200 dark:stroke-slate-700"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        {points.map((point, index) => {
          if (point.precipitation <= 0) return null;
          // Each bar spans until the next reading, so 3- and 6-hourly days don't become slivers.
          // The last reading's bar runs to midnight like the line does.
          const next = points[index + 1]?.hour ?? 24;
          const left = x(point.hour);
          const width = Math.max(1, x(next) - left - 0.5);
          const height = Math.max(
            2,
            Math.min(point.precipitation / precipitationPeak, 1) *
              TREND_HEIGHT *
              TREND_RAIN_SHARE,
          );
          return (
            <rect
              key={point.hour}
              x={left}
              y={TREND_HEIGHT - height}
              width={width}
              height={height}
              className="fill-sky-400/30 dark:fill-sky-400/25"
            />
          );
        })}
        {coordinates.length > 1 ? (
          <g className="text-orange-500 dark:text-orange-400">
            <path d={area} fill={`url(#${fillId})`} />
            <path
              d={line}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        ) : null}
      </svg>
      {hovered ? (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-px bg-slate-300 dark:bg-slate-600"
            style={{ left: `${hoverLeft}%` }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-500 ring-2 ring-white dark:bg-orange-400 dark:ring-slate-900"
            style={{ left: `${hoverLeft}%`, top: `${hoverTop}%` }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-full z-10 mb-1.5 flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium tabular-nums shadow-md dark:border-slate-700 dark:bg-slate-800"
            style={{ left: `${hoverLeft}%`, transform: `translateX(${labelShift})` }}
          >
            <span className="text-slate-500 dark:text-slate-400">{formatTrendHour(hovered.hour)}</span>
            <span className="text-sm leading-none">{getConditionEmoji(hovered.iconCode)}</span>
            <span className="text-orange-600 dark:text-orange-400">
              {Math.round(hovered.temperature)}°C
            </span>
            <span className="text-sky-600 dark:text-sky-400">
              {hovered.precipitation.toFixed(1)} mm
            </span>
          </span>
        </>
      ) : null}
    </div>
  );
}

function formatTrendHour(hour: number): string {
  const totalMinutes = Math.round(hour * 60);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function asDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function DayBreakdown({
  forecasts,
  sunTimes,
  fadedBefore,
  windUnit,
  caption,
}: {
  forecasts: SerializableHourlyForecast[];
  sunTimes: SerializableSunTimes | null;
  fadedBefore?: Date;
  windUnit: WindUnit;
  caption: string;
}) {
  const tTable = useTranslations("table");
  const tHourly = useTranslations("hourly");
  const tWind = useTranslations("wind");

  const normalizedForecasts = forecasts.map((forecast) => ({
    ...forecast,
    time: asDate(forecast.time),
  }));

  const dayKey = normalizedForecasts[0]
    ? getLatviaDayKey(normalizedForecasts[0].time)
    : null;
  const normalizedSunTimes = sunTimes
    ? {
        sunrise: asDate(sunTimes.sunrise),
        sunset: asDate(sunTimes.sunset),
      }
    : null;
  const sunEventsByForecastTime =
    normalizedSunTimes && dayKey
      ? getSunEventsByForecastTime(normalizedForecasts, {
          [dayKey]: normalizedSunTimes,
        })
      : new Map<string, SunEvent[]>();

  return (
    <div className="overflow-x-auto px-3 pt-1 pb-3">
      <div className="space-y-0 divide-y divide-slate-100 md:hidden dark:divide-slate-800">
        {normalizedForecasts.map((forecast) => {
          const sunEvents = sunEventsByForecastTime.get(forecast.time.toISOString()) ?? [];
          const isPast =
            fadedBefore != null && getLatviaWallClock(forecast.time) < fadedBefore;

          return (
            <article
              key={`mobile-${forecast.time.toISOString()}`}
              className={`flex items-center gap-3 py-2.5 ${isPast ? "opacity-45" : ""}`}
            >
              <time
                dateTime={forecast.time.toISOString()}
                className="w-12 shrink-0 text-sm font-medium tabular-nums text-slate-700 dark:text-slate-200"
              >
                {formatLatviaTime(forecast.time, "HH:mm")}
              </time>
              <span className="w-7 shrink-0 text-center text-xl" aria-hidden="true">
                {getConditionEmoji(forecast.iconCode)}
              </span>
              <span
                className={`w-14 shrink-0 text-sm font-semibold tabular-nums ${METRIC_TEXT_CLASS_NAMES.temperature}`}
              >
                {Math.round(forecast.temperature)}°C
              </span>
              <span
                className={`flex min-w-0 flex-1 items-center gap-1 text-xs tabular-nums ${METRIC_TEXT_CLASS_NAMES.precipitation}`}
              >
                {formatOptionalPercent(forecast.precipitationProbability)}
                {forecast.precipitation > 0
                  ? ` · ${forecast.precipitation.toFixed(1)} mm`
                  : null}
              </span>
              <span
                className={`shrink-0 text-xs whitespace-nowrap tabular-nums ${METRIC_TEXT_CLASS_NAMES.wind}`}
              >
                {formatWindSpeed(forecast.windSpeed, windUnit)}{" "}
                <WindArrow degrees={forecast.windDirection} />
              </span>
              {sunEvents.length > 0 ? (
                <span className="sr-only">
                  {sunEvents
                    .map(
                      (sunEvent) =>
                        `${tTable(sunEvent.event)} ${formatLatviaTime(asDate(sunEvent.time), "HH:mm")}`,
                    )
                    .join(", ")}
                </span>
              ) : null}
            </article>
          );
        })}
      </div>
      <table className="relative hidden min-w-full text-left text-sm md:table">
        <caption className="sr-only">
          {caption} — {tTable("title")}
        </caption>
        <thead>
          <tr className="text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">
            <th scope="col" className="py-2 pr-3 pl-3 font-medium">
              {tTable("time")}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              <span className="sr-only">{tHourly("condition")}</span>
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {tTable("temp")}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {tTable("feels")}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {tTable("precip")}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {tTable("rainPercent")}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {tTable("wind")}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {tTable("humidity")}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {tTable("cloudCover")}
            </th>
            <th scope="col" className="py-2 font-medium">
              {tTable("pressure")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {normalizedForecasts.map((forecast, index) => {
            const sunEvents = sunEventsByForecastTime.get(forecast.time.toISOString()) ?? [];
            const isPast =
              fadedBefore != null && getLatviaWallClock(forecast.time) < fadedBefore;

            return (
              <tr
                key={forecast.time.toISOString()}
                className={`transition-colors duration-150 motion-reduce:transition-none hover:bg-sky-200 dark:hover:bg-slate-700 ${
                  index % 2 === 0
                    ? "bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300"
                    : "bg-sky-50 text-slate-600 dark:bg-slate-800/50 dark:text-slate-300"
                } ${isPast ? "opacity-45" : ""}`}
              >
                <td className="py-1.5 pr-3 pl-3 tabular-nums">
                  <time dateTime={forecast.time.toISOString()}>
                    {formatLatviaTime(forecast.time, "HH:mm")}
                  </time>
                  {sunEvents.length > 0 ? (
                    <span className="mt-1 flex flex-col gap-1 text-[11px] leading-none text-amber-700 dark:text-amber-300">
                      {sunEvents.map((sunEvent) => (
                        <span
                          key={sunEvent.event}
                          className="inline-flex w-fit items-center gap-1 rounded-full bg-amber-50 px-1.5 py-1 font-medium tabular-nums dark:bg-amber-950/50"
                        >
                          <span aria-hidden="true">
                            {sunEvent.event === "sunrise" ? "☀️" : "🌙"}
                          </span>
                          <time dateTime={asDate(sunEvent.time).toISOString()}>
                            {formatLatviaTime(asDate(sunEvent.time), "HH:mm")}
                          </time>
                          <span>{tTable(sunEvent.event)}</span>
                        </span>
                      ))}
                    </span>
                  ) : null}
                </td>
                <td className="py-1.5 pr-3 text-base" aria-hidden="true">
                  {getConditionEmoji(forecast.iconCode)}
                </td>
                <td
                  className={`py-1.5 pr-3 font-semibold tabular-nums ${METRIC_TEXT_CLASS_NAMES.temperature}`}
                >
                  {Math.round(forecast.temperature)}°C
                </td>
                <td className="py-1.5 pr-3 tabular-nums">{Math.round(forecast.feelsLike)}°C</td>
                <td className={`py-1.5 pr-3 tabular-nums ${METRIC_TEXT_CLASS_NAMES.precipitation}`}>
                  {forecast.precipitation > 0 ? `${forecast.precipitation.toFixed(1)} mm` : "—"}
                </td>
                <td className={`py-1.5 pr-3 tabular-nums ${METRIC_TEXT_CLASS_NAMES.precipitation}`}>
                  {formatOptionalPercent(forecast.precipitationProbability)}
                </td>
                <td
                  className={`py-1.5 pr-3 whitespace-nowrap tabular-nums ${METRIC_TEXT_CLASS_NAMES.wind}`}
                >
                  {formatWindSpeed(forecast.windSpeed, windUnit)}{" "}
                  <WindArrow degrees={forecast.windDirection} />{" "}
                  {tWind(`directions.${getWindDirection(forecast.windDirection)}`)}
                </td>
                <td className="py-1.5 pr-3 tabular-nums">{Math.round(forecast.humidity)}%</td>
                <td className="py-1.5 pr-3 tabular-nums">{formatOptionalPercent(forecast.cloudCover)}</td>
                <td className="py-1.5 tabular-nums">{forecast.pressure.toFixed(0)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ChevronIcon({ open = false }: { open?: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 motion-reduce:transition-none dark:text-slate-500 ${
        open ? "rotate-90" : ""
      }`}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.168 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function DropletIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path d="M12 2.5S5.5 9.5 5.5 14a6.5 6.5 0 0 0 13 0c0-4.5-6.5-11.5-6.5-11.5Z" />
    </svg>
  );
}

function RainChanceIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5 shrink-0"
      aria-hidden="true"
    >
      <path d="M7 15a4.5 4.5 0 0 1-.5-8.97A6 6 0 0 1 18 7a3.5 3.5 0 0 1 0 7" />
      <path d="M8 18.5 7 20M12 18.5 11 20M16 18.5 15 20" />
    </svg>
  );
}

function WindArrow({ degrees }: { degrees: number }) {
  return (
    <svg
      aria-hidden="true"
      className="inline h-3 w-3"
      style={{ transform: `rotate(${degrees + 180}deg)` }}
      viewBox="0 0 16 16"
      fill="none"
    >
      <path
        d="M8 2v10M8 2L5 7M8 2l3 5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
