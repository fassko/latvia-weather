import { alarmCoversPoint, getWeatherAlarmPolygons, getWeatherWarnings } from "@/lib/weather/alarms";
import { getLocationPoints } from "@/lib/weather/fetch";
import type { WeatherAlarmPolygon, WeatherLocation } from "@/lib/weather/types";
import { isApnsConfigured, isUnregistered, sendApns, type ApnsNotification } from "./apns";
import { isFcmConfigured, isFcmUnregistered, sendFcm, type FcmMessage } from "./fcm";
import {
  claimWarning,
  devicesWatching,
  parkWarning,
  releaseWarning,
  removeDevices,
  unhandledWarnings,
  watchedPlaces,
  type PushLanguage,
} from "./devices";

/**
 * Pushes a notification as soon as LVĢMC issues a warning, or raises its level, for a place a device watches.
 * Runs from the Vercel cron every few minutes. The app's own background-refresh alerts use the same
 * "id:level" key and stay quiet while push is registered.
 */

const LEVEL_NAMES: Record<PushLanguage, Record<WeatherAlarmPolygon["level"], string>> = {
  lv: { yellow: "Dzeltenais", orange: "Oranžais", red: "Sarkanais", unknown: "Brīdinājums" },
  en: { yellow: "Yellow", orange: "Orange", red: "Red", unknown: "Warning" },
  ru: { yellow: "Жёлтый", orange: "Оранжевый", red: "Красный", unknown: "Предупреждение" },
};

export const THREAD_ID = "latvia-weather-warnings";

export function warningKey(alarm: Pick<WeatherAlarmPolygon, "id" | "level">): string {
  return `${alarm.id}:${alarm.level}`;
}

const LOCAL_TIME = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/;
const RIGA = "Europe/Riga";

/** LVĢMC times are Latvian local time without a zone ("2026-12-01T19:00:00"); ISO times with a zone also work. */
export function parseWarningTime(value: string): Date | null {
  const match = LOCAL_TIME.exec(value.trim());
  if (!match) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const [year, month, day, hour, minute, second] = match.slice(1).map((part) => Number(part ?? 0));
  const asUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  // Riga's offset at that moment (2 or 3 hours), found by formatting the UTC guess in Riga time.
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: RIGA,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(asUtc));
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const rigaAsUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return new Date(asUtc - (rigaAsUtc - asUtc));
}

const LOCALES: Record<PushLanguage, string> = { lv: "lv-LV", en: "en-GB", ru: "ru-RU" };

/** "01.12. 19:00 – 02.12. 12:00", in Latvian time like the app. */
export function validityText(alarm: Pick<WeatherAlarmPolygon, "timeFrom" | "timeTill">, language: PushLanguage): string {
  const format = new Intl.DateTimeFormat(LOCALES[language], {
    timeZone: RIGA,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const formatted = (value: string) => {
    const date = parseWarningTime(value);
    return date ? format.format(date) : value;
  };
  return `${formatted(alarm.timeFrom)} – ${formatted(alarm.timeTill)}`;
}

/** Same layout as the app's local warning alert: "⚠️ Orange · Rīga, Jūrmala" and the warning text with its validity. */
export function warningMessage(
  alarm: WeatherAlarmPolygon,
  language: PushLanguage,
  placeNames: string[],
): { title: string; body: string } {
  const text = (language === "lv" ? alarm.textLv : alarm.textEn) || alarm.textLv || alarm.textEn;
  return {
    title: `⚠️ ${LEVEL_NAMES[language][alarm.level]} · ${placeNames.join(", ")}`,
    body: `${text}\n${validityText(alarm, language)}`,
  };
}

export function isCurrent(alarm: WeatherAlarmPolygon, now: Date): boolean {
  if (alarm.isStale) return false;
  const till = parseWarningTime(alarm.timeTill);
  return !till || till > now;
}

/** The watched places each alarm covers. */
export function coveredPlaces(
  alarm: Pick<WeatherAlarmPolygon, "rings">,
  locations: readonly WeatherLocation[],
  watched: ReadonlySet<string>,
): string[] {
  return locations
    .filter((location) => watched.has(location.id) && alarmCoversPoint(alarm, location))
    .map((location) => location.id);
}

export interface WarningPushSummary {
  /** Warnings LVĢMC lists right now. */
  listed: number;
  /** Keys handled for the first time in this run. */
  fresh: string[];
  sent: number;
  failed: number;
  removed: number;
}

/**
 * Runs from the cron. A quiet run is one small LVĢMC request and one Redis command: the warning list (no areas)
 * is checked against the keys already handled, and only something new loads the areas, places and devices.
 * Every warning with an area is marked handled, expired ones too, so they don't trigger the full path again; only
 * current ones are pushed. One listed without an area yet (the two datasets can update apart) is parked for an
 * hour and pushed once its area shows up.
 */
export async function runWarningPush(now = new Date()): Promise<WarningPushSummary> {
  const canSend = { ios: isApnsConfigured(), android: isFcmConfigured() };
  if (!canSend.ios && !canSend.android) throw new Error("Neither APNs nor FCM is configured.");
  const listed = (await getWeatherWarnings({ fresh: true, throwOnUnavailable: true })).filter(
    (warning) => !warning.isStale,
  );
  const keys = [...new Set(listed.map(warningKey))];
  const summary: WarningPushSummary = { listed: keys.length, fresh: [], sent: 0, failed: 0, removed: 0 };
  if ((await unhandledWarnings(keys)).length === 0) return summary;

  const alarms = await getWeatherAlarmPolygons({ fresh: true, throwOnUnavailable: true });
  const withArea = new Set(alarms.map(warningKey));
  const claimed: string[] = [];
  for (const key of withArea) {
    if (await claimWarning(key)) claimed.push(key);
  }
  for (const key of keys) {
    if (!withArea.has(key)) await parkWarning(key);
  }
  summary.fresh = claimed;
  const fresh = alarms.filter((alarm) => claimed.includes(warningKey(alarm)) && isCurrent(alarm, now));
  if (fresh.length === 0) return summary;

  try {
    const watched = new Set(await watchedPlaces());
    if (watched.size === 0) return summary;
    const locations = await getLocationPoints();
    const names = new Map(locations.map((location) => [location.id, location.name]));
    const notifications: ApnsNotification[] = [];
    const messages: FcmMessage[] = [];

    for (const alarm of fresh) {
      const places = coveredPlaces(alarm, locations, watched);
      const key = warningKey(alarm);
      for (const { id, device, places: affected } of await devicesWatching(places)) {
        if (!canSend[device.platform]) continue;
        const { title, body } = warningMessage(
          alarm,
          device.language,
          affected.map((place) => names.get(place) ?? place),
        );
        const expiresAt = parseWarningTime(alarm.timeTill) ?? undefined;
        if (device.platform === "android") {
          // Data only: the app posts it on its warnings channel with its map and share actions.
          messages.push({
            deviceId: id,
            token: device.token,
            collapseKey: `warning-${key}`,
            expiresAt,
            data: {
              type: "warning",
              warningKey: key,
              warningId: alarm.id,
              level: alarm.level,
              locationId: affected[0],
              title,
              body,
            },
          });
          continue;
        }
        notifications.push({
          deviceId: id,
          token: device.token,
          environment: device.environment,
          collapseId: `warning-${key}`,
          expiresAt,
          payload: {
            aps: {
              alert: { title, body },
              sound: "default",
              "thread-id": THREAD_ID,
              "interruption-level": alarm.level === "orange" || alarm.level === "red" ? "time-sensitive" : "active",
            },
            // Opens the forecast of a place the warning covers (the notification place when it's one of them).
            locationId: affected[0],
            warningKey: key,
          },
        });
      }
    }

    const apnsResults = notifications.length > 0 ? await sendApns(notifications) : [];
    const fcmResults = await sendFcm(messages);
    const results = [...apnsResults, ...fcmResults];
    const gone = [
      ...apnsResults.filter(isUnregistered),
      ...fcmResults.filter(isFcmUnregistered),
    ].map((result) => result.deviceId);
    summary.sent = results.filter((result) => result.status === 200).length;
    summary.failed = results.length - summary.sent;
    summary.removed = gone.length;
    await removeDevices([...new Set(gone)]);
    return summary;
  } catch (error) {
    // Nothing (or not everything) went out; let the next run try these warnings again.
    if (summary.sent === 0) await Promise.all(fresh.map((alarm) => releaseWarning(warningKey(alarm))));
    throw error;
  }
}
