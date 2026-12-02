import type { WeatherAlarmPolygon, WeatherWarning, WeatherWarningLevel } from "./types";

const DATASTORE_API =
  "https://data.gov.lv/dati/api/3/action/datastore_search";
const PAGE_SIZE = 5000;
const STALE_FALLBACK_MS = 6 * 60 * 60 * 1000;

/** Cache TTL for datastore fetches (matches LVĢMC weather revalidate). */
export const ALARMS_REVALIDATE_SECONDS = 900;

/** Official open-data package already used by the map alarm layer. */
export const ALARMS_SOURCE_LABEL = "data.gov.lv / LVĢMC";
export const ALARMS_DATASET_SLUG = "hidrometeorologiskie-bridinajumi";

const RESOURCE_IDS = {
  metadata: "59c111fb-8c9a-4a63-8284-0a64a2920681",
  polygons: "01dc7d3c-34e5-4cc3-8f1a-aaf022872a02",
  municipalitiesByWarning: "995139f7-ec05-489a-b2bb-732d5cf7ca7b",
  municipalities: "50aba289-6571-4ba7-9331-a7c1f5f9e19e",
} as const;

interface CachedValue<T> {
  value: T;
  storedAt: number;
}

interface DatastoreResponse<T> {
  success: boolean;
  result?: {
    records?: T[];
    total?: number;
  };
}

interface AlarmMetadataRecord {
  WARNING_NO: string;
  WEATHER_WARNING_EV_ID: number | string;
  INTENSITY_LV: string;
  INTENSITY_EN: string;
  REGIONS: string;
  REGIONS_EN: string;
  PARADIBA: string;
  PARADIBA_EN: string;
  TIME_FROM: string;
  TIME_TILL: string;
  TEKSTS_LV: string;
  TEKSTS_EN: string;
  RISKS_LV: string;
  RISKS_EN: string;
}

interface AlarmPolygonRecord {
  WEATHER_WARNING_EV_ID: number | string;
  POLIGON_ID: number | string;
  LAT: number | string;
  LON: number | string;
  NPK: number | string;
}

interface WarningMunicipalityRecord {
  WEATHER_WARNING_EV_ID: number | string;
  NOV_ID: number | string;
}

interface MunicipalityRecord {
  NOV_ID: number | string;
  NOSAUKUMS_LV: string;
  NOSAUKUMS_EN: string;
}

const weatherAlarmPolygonsCache: CachedValue<WeatherAlarmPolygon[]> = {
  value: [],
  storedAt: 0,
};
const weatherWarningsCache: CachedValue<WeatherWarning[]> = {
  value: [],
  storedAt: 0,
};

function rememberWeatherAlarmPolygons(value: WeatherAlarmPolygon[]) {
  weatherAlarmPolygonsCache.value = value;
  weatherAlarmPolygonsCache.storedAt = Date.now();
}

function hasUsableStaleAlarms(): boolean {
  return (
    weatherAlarmPolygonsCache.value.length > 0 &&
    Date.now() - weatherAlarmPolygonsCache.storedAt <= STALE_FALLBACK_MS
  );
}

function hasUsableStaleWarnings(): boolean {
  return (
    weatherWarningsCache.value.length > 0 &&
    Date.now() - weatherWarningsCache.storedAt <= STALE_FALLBACK_MS
  );
}

function getWarningLevel(intensity: string): WeatherWarningLevel {
  const normalized = intensity.toLocaleLowerCase("lv");

  if (normalized.includes("dzelten") || normalized.includes("yellow")) {
    return "yellow";
  }
  if (normalized.includes("oran") || normalized.includes("orange")) {
    return "orange";
  }
  if (normalized.includes("sarkan") || normalized.includes("red")) {
    return "red";
  }

  return "unknown";
}

function normalizeId(value: number | string): string {
  return String(value);
}

function splitRegionNames(value: string): string[] {
  return value
    .split(",")
    .map((region) => region.trim())
    .filter(Boolean);
}

function parseCoordinate(value: number | string): number | null {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

async function fetchDatastorePage<T>(
  resourceId: string,
  offset: number,
  fresh = false,
): Promise<{ records: T[]; total: number }> {
  const url = new URL(DATASTORE_API);
  url.searchParams.set("resource_id", resourceId);
  url.searchParams.set("limit", String(PAGE_SIZE));
  url.searchParams.set("offset", String(offset));

  // `fresh` skips the data cache: the warning push watcher has to see a new warning within minutes.
  const response = await fetch(
    url,
    fresh ? { cache: "no-store" } : { next: { revalidate: 900 } },
  );

  if (!response.ok) {
    throw new Error(`Datastore API returned ${response.status}`);
  }

  const payload = (await response.json()) as DatastoreResponse<T>;
  const records = payload.result?.records;
  const total = payload.result?.total;

  if (!payload.success || !Array.isArray(records) || typeof total !== "number") {
    throw new Error("Datastore API returned invalid data");
  }

  return { records, total };
}

async function fetchDatastoreRecords<T>(resourceId: string, fresh = false): Promise<T[]> {
  const records: T[] = [];
  let offset = 0;
  let total = 0;

  do {
    const page = await fetchDatastorePage<T>(resourceId, offset, fresh);
    records.push(...page.records);
    total = page.total;
    offset += page.records.length;
  } while (offset < total);

  return records;
}

function indexMunicipalityNames(records: MunicipalityRecord[]) {
  const namesById = new Map<
    string,
    { lv: string; en: string }
  >();

  for (const record of records) {
    namesById.set(normalizeId(record.NOV_ID), {
      lv: record.NOSAUKUMS_LV,
      en: record.NOSAUKUMS_EN,
    });
  }

  return namesById;
}

function groupMunicipalitiesByWarning(
  warningMunicipalities: WarningMunicipalityRecord[],
  municipalities: MunicipalityRecord[],
) {
  const namesById = indexMunicipalityNames(municipalities);
  const namesByWarningId = new Map<
    string,
    { lv: string[]; en: string[] }
  >();

  for (const record of warningMunicipalities) {
    const warningId = normalizeId(record.WEATHER_WARNING_EV_ID);
    const names = namesById.get(normalizeId(record.NOV_ID));
    if (!names) continue;

    const group = namesByWarningId.get(warningId) ?? { lv: [], en: [] };
    group.lv.push(names.lv);
    group.en.push(names.en);
    namesByWarningId.set(warningId, group);
  }

  for (const group of namesByWarningId.values()) {
    group.lv.sort((a, b) => a.localeCompare(b, "lv"));
    group.en.sort((a, b) => a.localeCompare(b, "en"));
  }

  return namesByWarningId;
}

function groupPolygonRings(records: AlarmPolygonRecord[]) {
  const ringsByWarningId = new Map<string, Map<string, AlarmPolygonRecord[]>>();

  for (const record of records) {
    const warningId = normalizeId(record.WEATHER_WARNING_EV_ID);
    const polygonId = normalizeId(record.POLIGON_ID);
    const polygonsForWarning =
      ringsByWarningId.get(warningId) ?? new Map<string, AlarmPolygonRecord[]>();
    const points = polygonsForWarning.get(polygonId) ?? [];

    points.push(record);
    polygonsForWarning.set(polygonId, points);
    ringsByWarningId.set(warningId, polygonsForWarning);
  }

  const rings = new Map<string, [number, number][][]>();

  for (const [warningId, polygons] of ringsByWarningId) {
    const warningRings: [number, number][][] = [];

    for (const points of polygons.values()) {
      const ring = points
        .toSorted((a, b) => Number(a.NPK) - Number(b.NPK))
        .map((point): [number, number] | null => {
          const lat = parseCoordinate(point.LAT);
          const lon = parseCoordinate(point.LON);
          return lat == null || lon == null ? null : [lat, lon];
        })
        .filter((point): point is [number, number] => point != null);

      if (ring.length >= 3) {
        warningRings.push(ring);
      }
    }

    if (warningRings.length > 0) {
      rings.set(warningId, warningRings);
    }
  }

  return rings;
}

export function buildWeatherAlarmPolygons(
  metadataRecords: AlarmMetadataRecord[],
  polygonRecords: AlarmPolygonRecord[],
  warningMunicipalities: WarningMunicipalityRecord[],
  municipalities: MunicipalityRecord[],
): WeatherAlarmPolygon[] {
  const ringsByWarningId = groupPolygonRings(polygonRecords);
  const municipalitiesByWarningId = groupMunicipalitiesByWarning(
    warningMunicipalities,
    municipalities,
  );

  return metadataRecords
    .map((metadata): WeatherAlarmPolygon | null => {
      const id = normalizeId(metadata.WEATHER_WARNING_EV_ID);
      const rings = ringsByWarningId.get(id);
      if (!rings) return null;

      const municipalityNames = municipalitiesByWarningId.get(id) ?? {
        lv: [],
        en: [],
      };

      return {
        id,
        warningNo: metadata.WARNING_NO,
        level: getWarningLevel(metadata.INTENSITY_LV || metadata.INTENSITY_EN),
        intensityLv: metadata.INTENSITY_LV,
        intensityEn: metadata.INTENSITY_EN,
        regionsLv: metadata.REGIONS,
        regionsEn: metadata.REGIONS_EN,
        phenomenonLv: metadata.PARADIBA,
        phenomenonEn: metadata.PARADIBA_EN,
        timeFrom: metadata.TIME_FROM,
        timeTill: metadata.TIME_TILL,
        textLv: metadata.TEKSTS_LV,
        textEn: metadata.TEKSTS_EN,
        risksLv: metadata.RISKS_LV,
        risksEn: metadata.RISKS_EN,
        municipalityNamesLv: municipalityNames.lv,
        municipalityNamesEn: municipalityNames.en,
        rings,
      };
    })
    .filter((alarm): alarm is WeatherAlarmPolygon => alarm != null);
}

export function buildWeatherWarnings(metadataRecords: AlarmMetadataRecord[]): WeatherWarning[] {
  return metadataRecords
    .filter((record) =>
      String(record.WEATHER_WARNING_EV_ID).trim() !== "" &&
      Boolean(record.TEKSTS_LV?.trim() || record.TEKSTS_EN?.trim()),
    )
    .map((record) => ({
      id: normalizeId(record.WEATHER_WARNING_EV_ID),
      textLv: record.TEKSTS_LV,
      textEn: record.TEKSTS_EN,
      type: record.PARADIBA,
      color: record.INTENSITY_LV,
      level: getWarningLevel(record.INTENSITY_LV || record.INTENSITY_EN),
      iconCode: "",
      regions: splitRegionNames(record.REGIONS),
      regionNamesLv: splitRegionNames(record.REGIONS),
      regionNamesEn: splitRegionNames(record.REGIONS_EN),
    }));
}

export async function getWeatherWarnings(options?: {
  throwOnUnavailable?: boolean;
  /** Bypass the 15-minute data cache. */
  fresh?: boolean;
}): Promise<WeatherWarning[]> {
  try {
    const metadataRecords = await fetchDatastoreRecords<AlarmMetadataRecord>(
      RESOURCE_IDS.metadata,
      options?.fresh ?? false,
    );
    const warnings = buildWeatherWarnings(metadataRecords);
    weatherWarningsCache.value = warnings;
    weatherWarningsCache.storedAt = Date.now();
    return warnings;
  } catch (error) {
    if (hasUsableStaleWarnings()) {
      return weatherWarningsCache.value.map((warning) => ({
        ...warning,
        isStale: true,
      }));
    }

    if (options?.throwOnUnavailable) throw error;
    return [];
  }
}

export async function getWeatherAlarmPolygons(options?: {
  throwOnUnavailable?: boolean;
  /** Bypass the 15-minute data cache. */
  fresh?: boolean;
}): Promise<WeatherAlarmPolygon[]> {
  const fresh = options?.fresh ?? false;
  try {
    const [
      metadataRecords,
      polygonRecords,
      warningMunicipalities,
      municipalities,
    ] = await Promise.all([
      fetchDatastoreRecords<AlarmMetadataRecord>(RESOURCE_IDS.metadata, fresh),
      fetchDatastoreRecords<AlarmPolygonRecord>(RESOURCE_IDS.polygons, fresh),
      fetchDatastoreRecords<WarningMunicipalityRecord>(
        RESOURCE_IDS.municipalitiesByWarning,
        fresh,
      ),
      // Municipality names barely change; the cached copy is fine.
      fetchDatastoreRecords<MunicipalityRecord>(RESOURCE_IDS.municipalities),
    ]);

    const alarms = buildWeatherAlarmPolygons(
      metadataRecords,
      polygonRecords,
      warningMunicipalities,
      municipalities,
    );
    rememberWeatherAlarmPolygons(alarms);
    return alarms;
  } catch (error) {
    if (hasUsableStaleAlarms()) {
      return weatherAlarmPolygonsCache.value.map((alarm) => ({
        ...alarm,
        isStale: true,
      }));
    }

    if (options?.throwOnUnavailable) throw error;
    return [];
  }
}

/**
 * Ray-casting point-in-polygon test.
 * Rings are `[lat, lon][]` (same order as Leaflet) — treat lat as Y, lon as X.
 */
export function pointInRing(
  point: { lat: number; lon: number },
  ring: readonly [number, number][],
): boolean {
  if (ring.length < 3) return false;

  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [latI, lonI] = ring[i];
    const [latJ, lonJ] = ring[j];
    const crosses =
      latI > point.lat !== latJ > point.lat &&
      point.lon <
        ((lonJ - lonI) * (point.lat - latI)) / (latJ - latI) + lonI;
    if (crosses) inside = !inside;
  }

  return inside;
}

/** True when the point falls inside any ring of the alarm polygon. */
export function alarmCoversPoint(
  alarm: Pick<WeatherAlarmPolygon, "rings">,
  point: { lat: number; lon: number },
): boolean {
  if (!Number.isFinite(point.lat) || !Number.isFinite(point.lon)) {
    return false;
  }

  return alarm.rings.some((ring) => pointInRing(point, ring));
}

export function filterAlarmsByCoordinates(
  alarms: readonly WeatherAlarmPolygon[],
  point: { lat: number; lon: number },
): WeatherAlarmPolygon[] {
  return alarms.filter((alarm) => alarmCoversPoint(alarm, point));
}
