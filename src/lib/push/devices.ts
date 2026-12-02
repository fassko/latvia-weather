import { createHash } from "crypto";
import { isValidLocationId } from "@/lib/weather/locations";
import { redisPipeline, type RedisCommand } from "./redis";

/**
 * Devices registered for warning pushes, in Redis:
 * - `push:device:{id}`: the device record (JSON), expiring when the app hasn't refreshed it for 60 days.
 * - `push:place:{placeId}`: ids of the devices watching that place.
 * - `push:places`: every place someone watches, so the watcher only checks those.
 * `id` is a hash of the push token, so keys stay short and the token is only in the record.
 */

export type PushPlatform = "ios" | "android";
export type PushEnvironment = "production" | "sandbox";
export type PushLanguage = "lv" | "en" | "ru";

export interface PushDevice {
  token: string;
  platform: PushPlatform;
  /** APNs environment; Android ignores it. */
  environment: PushEnvironment;
  language: PushLanguage;
  /** Notification place first, then favourites. */
  places: string[];
  updatedAt: string;
}

export const DEVICE_TTL_SECONDS = 60 * 60 * 24 * 60;
export const MAX_PLACES = 30;
const PLACES_KEY = "push:places";

export const deviceKey = (id: string) => `push:device:${id}`;
export const placeKey = (placeId: string) => `push:place:${placeId}`;

export function deviceId(token: string): string {
  return createHash("sha256").update(token).digest("hex").slice(0, 32);
}

const TOKEN_PATTERN = /^[A-Za-z0-9_:.\-]{16,512}$/;

/** Checks a registration request body; returns the device or an error message. */
export function parseRegistration(
  body: unknown,
  now = new Date(),
): { device: PushDevice } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Expected a JSON object." };
  const value = body as Record<string, unknown>;

  const token = value.token;
  if (typeof token !== "string" || !TOKEN_PATTERN.test(token)) {
    return { error: "Invalid token." };
  }

  const platform = value.platform;
  if (platform !== "ios" && platform !== "android") {
    return { error: 'platform must be "ios" or "android".' };
  }

  const environment = value.environment ?? "production";
  if (environment !== "production" && environment !== "sandbox") {
    return { error: 'environment must be "production" or "sandbox".' };
  }

  const language = value.language ?? "lv";
  if (language !== "lv" && language !== "en" && language !== "ru") {
    return { error: 'language must be "lv", "en" or "ru".' };
  }

  if (!Array.isArray(value.places)) return { error: "places must be an array." };
  const places = [...new Set(value.places)].filter(
    (place): place is string => typeof place === "string" && isValidLocationId(place),
  );
  if (places.length > MAX_PLACES) return { error: `At most ${MAX_PLACES} places.` };

  return {
    device: {
      token,
      platform,
      environment,
      language,
      places,
      updatedAt: now.toISOString(),
    },
  };
}

function parseDevice(value: unknown): PushDevice | null {
  if (typeof value !== "string") return null;
  try {
    return JSON.parse(value) as PushDevice;
  } catch {
    return null;
  }
}

/** Saves the device and moves it to its current places. Registering with no places unregisters it. */
export async function registerDevice(device: PushDevice): Promise<void> {
  if (device.places.length === 0) {
    await unregisterDevice(device.token);
    return;
  }
  const id = deviceId(device.token);
  const [previousValue] = await redisPipeline([["GET", deviceKey(id)]]);
  const previous = parseDevice(previousValue);
  const removed = (previous?.places ?? []).filter((place) => !device.places.includes(place));

  await redisPipeline([
    ["SET", deviceKey(id), JSON.stringify(device), "EX", DEVICE_TTL_SECONDS],
    ...device.places.map((place): RedisCommand => ["SADD", placeKey(place), id]),
    ["SADD", PLACES_KEY, ...device.places],
    ...removed.map((place): RedisCommand => ["SREM", placeKey(place), id]),
  ]);
}

export async function unregisterDevice(token: string): Promise<void> {
  await removeDevices([deviceId(token)]);
}

/** Removes devices (unregistered, or tokens the push service rejected) and their place memberships. */
export async function removeDevices(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const values = await redisPipeline(ids.map((id) => ["GET", deviceKey(id)]));
  const commands: RedisCommand[] = [];
  ids.forEach((id, index) => {
    const device = parseDevice(values[index]);
    commands.push(["DEL", deviceKey(id)]);
    for (const place of device?.places ?? []) commands.push(["SREM", placeKey(place), id]);
  });
  await redisPipeline(commands);
}

/** Places at least one device watches. */
export async function watchedPlaces(): Promise<string[]> {
  const [members] = await redisPipeline([["SMEMBERS", PLACES_KEY]]);
  return Array.isArray(members) ? (members as string[]) : [];
}

/**
 * The devices watching any of the places, each with the subset of those places it watches (in its own order).
 * Cleans up after expired devices and places nobody watches any more.
 */
export async function devicesWatching(
  places: string[],
): Promise<Array<{ id: string; device: PushDevice; places: string[] }>> {
  if (places.length === 0) return [];
  const memberLists = await redisPipeline(places.map((place) => ["SMEMBERS", placeKey(place)]));
  const ids = new Set<string>();
  const emptyPlaces: string[] = [];
  places.forEach((place, index) => {
    const members = (memberLists[index] as string[] | null) ?? [];
    if (members.length === 0) emptyPlaces.push(place);
    for (const id of members) ids.add(id);
  });

  const idList = [...ids];
  const values: unknown[] = [];
  for (let start = 0; start < idList.length; start += 500) {
    const chunk = idList.slice(start, start + 500);
    const [result] = await redisPipeline([["MGET", ...chunk.map(deviceKey)]]);
    values.push(...((result as unknown[]) ?? []));
  }

  const cleanup: RedisCommand[] = emptyPlaces.length > 0 ? [["SREM", PLACES_KEY, ...emptyPlaces]] : [];
  const watching: Array<{ id: string; device: PushDevice; places: string[] }> = [];
  idList.forEach((id, index) => {
    const device = parseDevice(values[index]);
    if (!device) {
      // The record expired; drop the id from the sets that still list it.
      for (const place of places) cleanup.push(["SREM", placeKey(place), id]);
      return;
    }
    const matching = device.places.filter((place) => places.includes(place));
    if (matching.length > 0) watching.push({ id, device, places: matching });
  });
  await redisPipeline(cleanup);
  return watching;
}

const sentKey = (key: string) => `push:sent:${key}`;

/** The warning keys not handled yet; one Redis command, so a run with nothing new stays cheap. */
export async function unhandledWarnings(keys: string[]): Promise<string[]> {
  if (keys.length === 0) return [];
  const [values] = await redisPipeline([["MGET", ...keys.map(sentKey)]]);
  const sent = (values as unknown[] | null) ?? [];
  return keys.filter((_, index) => sent[index] == null);
}

/**
 * Marks a warning as handled; false when it already was (by an earlier or overlapping run). A parked warning
 * (listed before its area was published) can still be claimed.
 */
export async function claimWarning(key: string, ttlSeconds = 60 * 60 * 24 * 14): Promise<boolean> {
  const [previous] = await redisPipeline([["SET", sentKey(key), "1", "EX", ttlSeconds, "GET"]]);
  return previous == null || previous === PARKED;
}

const PARKED = "parked";

/** A listed warning without an area yet: skipped by the quick check for a while, then looked at again. */
export async function parkWarning(key: string, ttlSeconds = 60 * 60): Promise<void> {
  await redisPipeline([["SET", sentKey(key), PARKED, "NX", "EX", ttlSeconds]]);
}

export async function releaseWarning(key: string): Promise<void> {
  await redisPipeline([["DEL", sentKey(key)]]);
}
