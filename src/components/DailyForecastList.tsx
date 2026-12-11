import { format, isWeekend } from "date-fns";
import { getLocale, getTranslations } from "next-intl/server";
import {
  DailyForecastAccordion,
  type DailyForecastDayRow,
} from "@/components/DailyForecastAccordion";
import { getDateFnsLocale, getDatePattern } from "@/lib/date-locale";
import { getUpcomingHourlyForecasts } from "@/lib/weather/chart-data";
import {
  buildUpcomingDailyGroups,
  groupForecastsByDay,
} from "@/lib/weather/daily";
import type { SunTimesByDay } from "@/lib/weather/sun";
import {
  formatLatviaTime,
  getLatviaDayKey,
  getLatviaStartOfHour,
  getLatviaWallClock,
} from "@/lib/weather/timezone";
import { getWindUnitsCookie } from "@/lib/weather/wind-units-cookie.server";
import type { HourlyForecast } from "@/lib/weather/types";

interface DailyForecastListProps {
  forecasts: HourlyForecast[];
  sunTimesByDay: SunTimesByDay;
}

/** Server: build summary rows; client accordion mounts hourly tables on expand. */
export async function DailyForecastList({
  forecasts,
  sunTimesByDay,
}: DailyForecastListProps) {
  const locale = await getLocale();
  const t = await getTranslations("dailyList");
  const dateLocale = getDateFnsLocale(locale);
  const windUnit = await getWindUnitsCookie();
  const now = new Date();
  const todayKey = getLatviaDayKey(now);
  const currentHour = getLatviaStartOfHour(now);

  const rows = buildUpcomingDailyGroups(forecasts, getUpcomingHourlyForecasts(forecasts));
  const forecastsByDay = new Map(
    groupForecastsByDay(forecasts).map((group) => [group.dayKey, group.forecasts]),
  );

  if (rows.length === 0) return null;

  const days: DailyForecastDayRow[] = rows.map((row) => {
    const { summary } = row;
    const isToday = row.dayKey === todayKey;
    const weekday = isToday
      ? t("today")
      : format(row.date, getDatePattern(locale, "dailyWeekday"), {
          locale: dateLocale,
        });
    const dateLabel = format(row.date, getDatePattern(locale, "dailyDate"), {
      locale: dateLocale,
    });
    const sunTimes = sunTimesByDay[row.dayKey] ?? null;
    const breakdownForecasts =
      isToday ? (forecastsByDay.get(row.dayKey) ?? row.forecasts) : row.forecasts;

    return {
      dayKey: row.dayKey,
      weekday,
      dateLabel,
      weekend: isWeekend(row.date),
      isToday,
      low: Math.round(summary.minTemperature),
      high: Math.round(summary.maxTemperature),
      trend: breakdownForecasts.map((forecast) => {
        const wallClock = getLatviaWallClock(forecast.time);
        return {
          hour: wallClock.getHours() + wallClock.getMinutes() / 60,
          temperature: forecast.temperature,
          precipitation: forecast.precipitation,
          iconCode: forecast.iconCode,
        };
      }),
      iconCode: summary.representativeIconCode,
      precipMm: summary.totalPrecipitation,
      maxWindSpeed: summary.maxWindSpeed,
      maxWindDirection: summary.windDirectionAtMaxWind,
      rainChance: summary.maxPrecipitationProbability === null
        ? null : Math.round(summary.maxPrecipitationProbability),
      sunriseLabel: sunTimes ? formatLatviaTime(sunTimes.sunrise, "HH:mm") : null,
      sunsetLabel: sunTimes ? formatLatviaTime(sunTimes.sunset, "HH:mm") : null,
      // ISO strings so the client accordion can hydrate (Date is not RSC-safe).
      forecasts: breakdownForecasts.map((forecast) => ({
        ...forecast,
        time: forecast.time.toISOString(),
      })),
      sunTimes: sunTimes
        ? {
            sunrise: sunTimes.sunrise.toISOString(),
            sunset: sunTimes.sunset.toISOString(),
          }
        : null,
    };
  });

  return (
    <DailyForecastAccordion
      title={t("title")}
      days={days}
      windUnit={windUnit}
      fadedBeforeIso={currentHour.toISOString()}
    />
  );
}
