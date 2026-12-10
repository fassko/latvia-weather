import assert from "node:assert/strict";
import { after, test } from "node:test";
import { distanceKm, findNearestLocation } from "../src/lib/weather/coordinates.ts";
import {
  buildUpcomingDailyGroups,
  groupForecastsByDay,
} from "../src/lib/weather/daily.ts";
import {
  formatLaiks,
  getHourlyForecast,
  getLocationPoints,
  getWeatherWarnings,
} from "../src/lib/weather/fetch.ts";
import {
  getRemainingTodayForecasts,
  getUpcomingHourlyForecasts,
  getUpcomingTodayForecasts,
} from "../src/lib/weather/chart-data.ts";
import {
  getConditionKey,
  getConditionEmoji,
  getWindDirection,
  parseHourlyForecast,
  parseHourlyForecasts,
  parseNumber,
} from "../src/lib/weather/parse.ts";
import {
  addForecastHours,
  getNextLatviaMidnight,
  parseLaiks,
  parseLaiksCandidates,
} from "../src/lib/weather/timezone.ts";
import { getConditionGroup } from "../src/lib/weather/condition-group.ts";
import type { HourlyForecastRaw } from "../src/lib/weather/types.ts";

const originalFetch = globalThis.fetch;

function rawForecast(laiks: string, temperature: string): HourlyForecastRaw {
  return {
    punkts: "P269",
    nosaukums: "Rīga",
    novads: "Rīga",
    laiks,
    temperatura: temperature,
    veja_atrums: "3.6",
    veja_virziens: "159.3",
    brazmas: "7.5",
    nokrisni_1h: "0",
    relativais_mitrums: "93",
    laika_apstaklu_ikona: "2102",
    spiediens: "1016",
    sajutu_temperatura: "4.9",
    sniegs: "0",
    makoni: "16.8",
    nokrisnu_varbutiba: "0.7",
    uvi_indekss: "0",
    perkons: "0",
  };
}

after(() => {
  globalThis.fetch = originalFetch;
});

test("formatLaiks formats Europe/Riga local hours across midnight and DST", () => {
  assert.equal(formatLaiks(new Date("2026-01-01T22:30:00.000Z")), "202601020000");
  assert.equal(formatLaiks(new Date("2026-03-29T00:30:00.000Z")), "202603290200");
  assert.equal(formatLaiks(new Date("2026-03-29T01:30:00.000Z")), "202603290400");
});

test("parseLaiks resolves hours around the autumn DST fallback", () => {
  assert.equal(parseLaiks("202610250200").toISOString(), "2026-10-24T23:00:00.000Z");
  assert.deepEqual(
    parseLaiksCandidates("202610250300").map((time) => time.toISOString()),
    ["2026-10-25T00:00:00.000Z", "2026-10-25T01:00:00.000Z"],
  );
  assert.equal(parseLaiks("202610250400").toISOString(), "2026-10-25T02:00:00.000Z");
});

test("forecast offsets advance by elapsed hours across DST fallback", () => {
  const firstThreeAm = new Date("2026-10-25T00:30:00.000Z");
  assert.equal(addForecastHours(firstThreeAm, 0).toISOString(), "2026-10-25T00:00:00.000Z");
  assert.equal(addForecastHours(firstThreeAm, 1).toISOString(), "2026-10-25T01:00:00.000Z");
});

test("next Latvia midnight accounts for the 25-hour DST fallback day", () => {
  const fallbackDayStart = new Date("2026-10-24T21:00:00.000Z");
  const nextMidnight = getNextLatviaMidnight(fallbackDayStart);
  assert.equal(nextMidnight.toISOString(), "2026-10-25T22:00:00.000Z");
  assert.equal(nextMidnight.getTime() - fallbackDayStart.getTime(), 25 * 60 * 60 * 1000);
});

test("hourly parsing keeps two 03:00 hours and collapses provider duplicates", () => {
  const firstThreeAm = rawForecast("202610250300", "7.3");
  const secondThreeAm = rawForecast("202610250300", "7.1");
  const forecasts = parseHourlyForecasts([
    firstThreeAm,
    { ...firstThreeAm, nokrisnu_varbutiba: "0.9" },
    secondThreeAm,
    { ...secondThreeAm, nokrisnu_varbutiba: "0.9" },
    firstThreeAm,
    secondThreeAm,
  ]);

  assert.deepEqual(
    forecasts.map((forecast) => [forecast.time.toISOString(), forecast.temperature]),
    [
      ["2026-10-25T00:00:00.000Z", 7.3],
      ["2026-10-25T01:00:00.000Z", 7.1],
    ],
  );
});

test("parseNumber safely normalizes empty and invalid numeric values", () => {
  assert.equal(parseNumber("12.5"), 12.5);
  assert.equal(parseNumber(""), 0);
  assert.equal(parseNumber(null), 0);
  assert.equal(parseNumber("not-a-number"), 0);
});

test("parseHourlyForecasts derives hourly snowfall from snow-cover depth", () => {
  const row = (laiks: string, sniegs: string | null, icon: string) => ({
    ...rawForecast(laiks, "-1"),
    laika_apstaklu_ikona: icon,
    sniegs,
  });

  const overcast = parseHourlyForecasts([
    row("202612011000", "0.13", "1105"),
    row("202612011100", "0.13", "1105"),
    row("202612011200", "0.12", "1105"),
  ]);
  assert.deepEqual(overcast.map((f) => f.snow), [0, 0, 0]);
  assert.deepEqual(overcast.map((f) => f.snowCoverCm), [0.13, 0.13, 0.12]);

  const snowing = parseHourlyForecasts([
    row("202612011000", "0.10", "1604"),
    row("202612011100", "0.40", "1604"),
  ]);
  assert.deepEqual(snowing.map((f) => f.snow), [0, 0.3]);
  assert.deepEqual(snowing.map((f) => f.snowCoverCm), [0.1, 0.4]);

  const jitter = parseHourlyForecasts([
    row("202612011000", "0.13", "2105"),
    row("202612011100", "0.14", "2105"),
  ]);
  assert.deepEqual(jitter.map((f) => f.snow), [0, 0]);

  const missing = parseHourlyForecasts([row("202612011000", null, "1105")]);
  assert.equal(missing[0].snow, null);
  assert.equal(missing[0].snowCoverCm, null);
});

test("parseHourlyForecast maps raw LVGMC fields", () => {
  const forecast = parseHourlyForecast({
    punkts: "P269",
    nosaukums: "Rīga",
    novads: "Rīga",
    laiks: "202607061200",
    temperatura: "24.7",
    veja_atrums: "3.4",
    veja_virziens: "225",
    brazmas: "7.8",
    nokrisni_1h: "0.3",
    relativais_mitrums: "61",
    laika_apstaklu_ikona: "1102",
    spiediens: "1012.4",
    sajutu_temperatura: "25.1",
    sniegs: "1.2",
    makoni: "34",
    nokrisnu_varbutiba: "42",
    uvi_indekss: "5",
    perkons: "7",
  });

  assert.equal(forecast.temperature, 24.7);
  assert.equal(forecast.feelsLike, 25.1);
  assert.equal(forecast.precipitationProbability, 42);
  assert.equal(forecast.snowCoverCm, 1.2);
  // Partly cloudy, no previous hour: cover is not snowfall.
  assert.equal(forecast.snow, 0);
  assert.equal(forecast.uvIndex, 5);
  assert.equal(forecast.thunderProbability, 7);
});

test("condition helpers map LVGMC pictogram codes correctly", () => {
  // Day/night clear
  assert.equal(getConditionKey("1101"), "clear_day");
  assert.equal(getConditionKey("2101"), "clear_night");
  assert.equal(getConditionEmoji("1101"), "☀️");
  assert.equal(getConditionEmoji("2101"), "🌙");

  // 14xx is mist/fog — must NOT be shown as snow (regression for summer "heavy snow")
  assert.equal(getConditionKey("1403"), "mist");
  assert.equal(getConditionKey("2403"), "mist");
  assert.equal(getConditionEmoji("1403"), "☁️");
  assert.equal(getConditionEmoji("2403"), "☁️");

  // Real snow is 16xx
  assert.equal(getConditionKey("1604"), "heavySnow");
  assert.equal(getConditionKey("2604"), "heavySnow");
  assert.equal(getConditionEmoji("1604"), "❄️");

  // Rain / thunder families
  assert.equal(getConditionKey("1506"), "rain");
  assert.equal(getConditionKey("1303"), "thunderRain");
  assert.equal(getConditionEmoji("1303"), "⛈️");

  assert.equal(getWindDirection(0), "N");
  assert.equal(getWindDirection(225), "SW");
  assert.equal(getWindDirection(247.5), "WSW");
  assert.equal(getWindDirection(359), "N");
});

test("Latvian wind direction abbreviations use local compass letters", async () => {
  const { readFile } = await import("node:fs/promises");
  const lv = JSON.parse(await readFile(new URL("../messages/lv.json", import.meta.url), "utf8"));
  assert.equal(lv.wind.directions.N, "Z");
  assert.equal(lv.wind.directions.E, "A");
  assert.equal(lv.wind.directions.S, "D");
  assert.equal(lv.wind.directions.W, "R");
  assert.equal(lv.wind.directions.SW, "DR");
  assert.equal(lv.wind.directions.WSW, "RDR");
});

test("condition groups follow official LVGMC pictogram families", () => {
  assert.equal(getConditionGroup("1403"), "fog");
  assert.equal(getConditionGroup("2403"), "fog");
  assert.equal(getConditionGroup("1604"), "snow");
  assert.equal(getConditionGroup("1506"), "rain");
  assert.equal(getConditionGroup("1501"), "drizzle");
  assert.equal(getConditionGroup("1303"), "thunder");
  assert.equal(getConditionGroup("1101"), "clearDay");
  assert.equal(getConditionGroup("2101"), "clearNight");
});

test("groupForecastsByDay uses Latvia day keys and wall-clock dates", () => {
  const forecasts = ["202607092100", "202607100100", "202607100300"].map((laiks) =>
    parseHourlyForecast({
      punkts: "P269",
      nosaukums: "Rīga",
      novads: "Rīga",
      laiks,
      temperatura: "21",
      veja_atrums: "2",
      veja_virziens: "180",
      brazmas: "4",
      nokrisni_1h: "0",
      relativais_mitrums: "70",
      laika_apstaklu_ikona: "1101",
      spiediens: "1010",
      sajutu_temperatura: "21",
      sniegs: null,
      makoni: "10",
      nokrisnu_varbutiba: "5",
      uvi_indekss: null,
      perkons: "0",
    }),
  );

  const groups = groupForecastsByDay(forecasts);

  assert.equal(groups.length, 2);
  assert.deepEqual(
    groups.map((group) => group.dayKey),
    ["2026-07-09", "2026-07-10"],
  );
  assert.deepEqual(
    groups.map((group) => group.forecasts.length),
    [1, 2],
  );
});

test("hourly forecast list starts from the current Latvia hour", () => {
  const forecasts = [
    "202607090300",
    "202607090400",
    "202607090500",
    "202607090600",
    "202607090700",
  ].map((laiks) =>
    parseHourlyForecast({
      punkts: "P269",
      nosaukums: "Rīga",
      novads: "Rīga",
      laiks,
      temperatura: "21",
      veja_atrums: "2",
      veja_virziens: "180",
      brazmas: "4",
      nokrisni_1h: "0",
      relativais_mitrums: "70",
      laika_apstaklu_ikona: "1101",
      spiediens: "1010",
      sajutu_temperatura: "21",
      sniegs: null,
      makoni: "10",
      nokrisnu_varbutiba: "5",
      uvi_indekss: null,
      perkons: "0",
    }),
  );

  const upcoming = getUpcomingHourlyForecasts(
    forecasts,
    new Date("2026-07-09T03:45:00.000Z"),
  );

  assert.deepEqual(
    upcoming.map((forecast) => formatLaiks(forecast.time)),
    ["202607090600", "202607090700"],
  );
});

test("hourly forecast list starts from the current hour", () => {
  const forecasts = [
    "202607080800",
    "202607081000",
    "202607081200",
    "202607081400",
    "202607090000",
  ].map((laiks) =>
    parseHourlyForecast({
      punkts: "P269",
      nosaukums: "Rīga",
      novads: "Rīga",
      laiks,
      temperatura: "21",
      veja_atrums: "2",
      veja_virziens: "180",
      brazmas: "4",
      nokrisni_1h: "0",
      relativais_mitrums: "70",
      laika_apstaklu_ikona: "1101",
      spiediens: "1010",
      sajutu_temperatura: "21",
      sniegs: null,
      makoni: "10",
      nokrisnu_varbutiba: "5",
      uvi_indekss: null,
      perkons: "0",
    }),
  );

  const upcoming = getUpcomingHourlyForecasts(
    forecasts,
    new Date("2026-07-08T07:30:00.000Z"),
  );

  assert.deepEqual(
    upcoming.map((forecast) => formatLaiks(forecast.time)),
    ["202607081000", "202607081200", "202607081400", "202607090000"],
  );
});

test("daily forecast groups drop prior days after Latvia midnight", () => {
  const forecasts = [
    "202607312200",
    "202607312300",
    "202608010900",
    "202608011000",
    "202608020800",
  ].map((laiks) =>
    parseHourlyForecast({
      punkts: "P269",
      nosaukums: "Rīga",
      novads: "Rīga",
      laiks,
      temperatura: "21",
      veja_atrums: "2",
      veja_virziens: "180",
      brazmas: "4",
      nokrisni_1h: "0",
      relativais_mitrums: "70",
      laika_apstaklu_ikona: "1101",
      spiediens: "1010",
      sajutu_temperatura: "21",
      sniegs: null,
      makoni: "10",
      nokrisnu_varbutiba: "5",
      uvi_indekss: null,
      perkons: "0",
    }),
  );

  // Saturday 09:38 Europe/Riga — Friday late hours must not remain as day 1.
  const groups = groupForecastsByDay(
    getUpcomingHourlyForecasts(forecasts, new Date("2026-08-01T06:38:00.000Z")),
  );

  assert.deepEqual(
    groups.map((group) => group.dayKey),
    ["2026-08-01", "2026-08-02"],
  );
  assert.deepEqual(
    groups[0].forecasts.map((forecast) => formatLaiks(forecast.time)),
    ["202608010900", "202608011000"],
  );
});

test("late-evening today summary keeps the full-day temperature range", () => {
  const tempsByLaiks: Record<string, string> = {
    "202608051500": "27.1",
    "202608051800": "28.7",
    "202608052100": "24.7",
    "202608052300": "23.2",
    "202608060900": "20.0",
    "202608061500": "27.0",
  };

  const forecasts = Object.entries(tempsByLaiks).map(([laiks, temperatura]) =>
    parseHourlyForecast({
      punkts: "P269",
      nosaukums: "Rīga",
      novads: "Rīga",
      laiks,
      temperatura,
      veja_atrums: "2",
      veja_virziens: "180",
      brazmas: "4",
      nokrisni_1h: "0",
      relativais_mitrums: "70",
      laika_apstaklu_ikona: "1101",
      spiediens: "1010",
      sajutu_temperatura: temperatura,
      sniegs: null,
      makoni: "10",
      nokrisnu_varbutiba: "5",
      uvi_indekss: null,
      perkons: "0",
    }),
  );

  // Wednesday 23:03 Europe/Riga — only 23:00 remains for today.
  const now = new Date("2026-08-05T20:03:00.000Z");
  const upcoming = getUpcomingHourlyForecasts(forecasts, now);
  const groups = buildUpcomingDailyGroups(forecasts, upcoming);

  assert.deepEqual(
    groups.map((group) => group.dayKey),
    ["2026-08-05", "2026-08-06"],
  );
  assert.deepEqual(
    groups[0].forecasts.map((forecast) => formatLaiks(forecast.time)),
    ["202608052300"],
  );
  assert.equal(groups[0].summary.minTemperature, 23.2);
  assert.equal(groups[0].summary.maxTemperature, 28.7);
  assert.equal(groups[1].summary.minTemperature, 20.0);
  assert.equal(groups[1].summary.maxTemperature, 27.0);
});

test("24h chart forecasts cover the next 24 hours from the current hour", () => {
  const forecasts = [
    "202607080800",
    "202607081000",
    "202607081200",
    "202607081400",
    "202607090000",
  ].map((laiks) =>
    parseHourlyForecast({
      punkts: "P269",
      nosaukums: "Rīga",
      novads: "Rīga",
      laiks,
      temperatura: "21",
      veja_atrums: "2",
      veja_virziens: "180",
      brazmas: "4",
      nokrisni_1h: "0",
      relativais_mitrums: "70",
      laika_apstaklu_ikona: "1101",
      spiediens: "1010",
      sajutu_temperatura: "21",
      sniegs: null,
      makoni: "10",
      nokrisnu_varbutiba: "5",
      uvi_indekss: null,
      perkons: "0",
    }),
  );

  const upcoming = getUpcomingTodayForecasts(
    forecasts,
    new Date("2026-07-08T07:30:00.000Z"),
  );

  assert.deepEqual(
    upcoming.map((forecast) => formatLaiks(forecast.time)),
    ["202607081000", "202607081200", "202607081400", "202607090000"],
  );
});

test("remaining today forecasts stop at Latvia midnight", () => {
  const forecasts = [
    "202607082000",
    "202607082200",
    "202607082300",
    "202607090000",
    "202607090100",
  ].map((laiks) =>
    parseHourlyForecast({
      punkts: "P269",
      nosaukums: "Rīga",
      novads: "Rīga",
      laiks,
      temperatura: "21",
      veja_atrums: "2",
      veja_virziens: "180",
      brazmas: "4",
      nokrisni_1h: "0",
      relativais_mitrums: "70",
      laika_apstaklu_ikona: "1101",
      spiediens: "1010",
      sajutu_temperatura: "21",
      sniegs: null,
      makoni: "10",
      nokrisnu_varbutiba: "5",
      uvi_indekss: null,
      perkons: "0",
    }),
  );

  const remainingToday = getRemainingTodayForecasts(
    forecasts,
    new Date("2026-07-08T18:30:00.000Z"),
  );

  assert.deepEqual(
    remainingToday.map((forecast) => formatLaiks(forecast.time)),
    ["202607082200", "202607082300"],
  );
});

test("distanceKm returns near-zero for identical coordinates and realistic Riga distance", () => {
  assert.equal(distanceKm({ lat: 56.9496, lon: 24.1052 }, { lat: 56.9496, lon: 24.1052 }), 0);
  const rigaToDaugavpils = distanceKm(
    { lat: 56.9496, lon: 24.1052 },
    { lat: 55.8714, lon: 26.5161 },
  );
  assert.ok(rigaToDaugavpils > 185 && rigaToDaugavpils < 200);
});

test("findNearestLocation returns the closest point and null for empty lists", () => {
  assert.equal(findNearestLocation({ lat: 56.95, lon: 24.1 }, []), null);

  const nearest = findNearestLocation(
    { lat: 56.95, lon: 24.1 },
    [
      { id: "liepaja", lat: 56.51, lon: 21.01 },
      { id: "riga", lat: 56.9496, lon: 24.1052 },
      { id: "daugavpils", lat: 55.87, lon: 26.53 },
    ],
  );

  assert.equal(nearest?.id, "riga");
});

test("findNearestLocation ignores locations without usable coordinates", () => {
  const nearest = findNearestLocation(
    { lat: 56.95, lon: 24.1 },
    [
      { id: "missing", lat: Number.NaN, lon: Number.NaN },
      { id: "riga", lat: 56.9496, lon: 24.1052 },
    ],
  );

  assert.equal(nearest?.id, "riga");
});

test("getHourlyForecast falls back to last successful data on transient API failure", async () => {
  const currentLaiks = formatLaiks(new Date());
  const rawForecast = [
    {
      punkts: "P269",
      nosaukums: "Rīga",
      novads: "Rīga",
      laiks: currentLaiks,
      temperatura: "21",
      veja_atrums: "2",
      veja_virziens: "180",
      brazmas: "4",
      nokrisni_1h: "0",
      relativais_mitrums: "70",
      laika_apstaklu_ikona: "1101",
      spiediens: "1010",
      sajutu_temperatura: "21",
      sniegs: null,
      makoni: "10",
      nokrisnu_varbutiba: "5",
      uvi_indekss: null,
      perkons: "0",
    },
  ];

  globalThis.fetch = async () =>
    new Response(JSON.stringify(rawForecast), {
      status: 200,
      headers: { "content-type": "application/json" },
    });

  const fresh = await getHourlyForecast("P269");
  assert.equal(fresh.forecasts[0].temperature, 21);

  globalThis.fetch = async () => new Response("Service unavailable", { status: 503 });

  const stale = await getHourlyForecast("P269");
  assert.equal(stale.forecasts[0].temperature, 21);
});

test("getLocationPoints never uses another forecast hour as stale fallback", async () => {
  const currentHour = new Date("2026-07-06T12:00:00.000Z");
  const nextHour = new Date("2026-07-06T13:00:00.000Z");
  const rawPoint = {
    punkts: "P269",
    nosaukums: "Rīga",
    novads: "Rīga",
    lat: "56.95",
    lon: "24.10",
    temperatura: "21",
    veja_atrums: "2",
    veja_virziens: "180",
    laika_apstaklu_ikona: "1101",
  };

  let requests = 0;
  globalThis.fetch = async () => {
    requests += 1;
    return new Response(JSON.stringify([rawPoint]), { status: 200 });
  };
  const fresh = await getLocationPoints(currentHour);
  assert.equal(fresh[0].id, "P269");
  const firstLookupRequests = requests;
  assert.equal((await getLocationPoints(currentHour))[0].id, "P269");
  assert.equal(requests, firstLookupRequests, "repeat lookups should reuse fresh location points");

  globalThis.fetch = async () => new Response("Service unavailable", { status: 503 });
  await assert.rejects(getLocationPoints(nextHour), /Location points API returned 503/);
  assert.equal((await getLocationPoints(currentHour))[0].id, "P269");
});

test("getWeatherWarnings falls back to stale warning data on transient API failure", async () => {
  const metadata = [
    {
      WARNING_NO: "1/1",
      WEATHER_WARNING_EV_ID: 1,
      INTENSITY_LV: "Oranžs",
      INTENSITY_EN: "Orange",
      REGIONS: "Rīga",
      REGIONS_EN: "Riga",
      PARADIBA: "Vētra",
      PARADIBA_EN: "Storm",
      TIME_FROM: "2026-10-22T12:00:00",
      TIME_TILL: "2026-10-22T18:00:00",
      TEKSTS_LV: "Brīdinājums",
      TEKSTS_EN: "Warning",
      RISKS_LV: "",
      RISKS_EN: "",
    },
  ];

  globalThis.fetch = async (input) => {
    assert.match(String(input), /data\.gov\.lv\/dati\/api\/3\/action\/datastore_search/);
    assert.match(String(input), /resource_id=59c111fb-8c9a-4a63-8284-0a64a2920681/);
    return new Response(JSON.stringify({
      success: true,
      result: { records: metadata, total: 1 },
    }), { status: 200 });
  };

  const fresh = await getWeatherWarnings();
  assert.equal(fresh[0].level, "orange");
  assert.equal(fresh[0].type, "Vētra");
  assert.deepEqual(fresh[0].regionNamesEn, ["Riga"]);
  assert.equal(fresh[0].isStale, undefined);

  globalThis.fetch = async () => new Response("Service unavailable", { status: 503 });

  const stale = await getWeatherWarnings();
  assert.equal(stale[0].textEn, "Warning");
  assert.equal(stale[0].isStale, true);
});

test("getHourlyForecast uses data.gov.lv when the primary forecast fails or expires", async () => {
  const future = new Date(Date.now() + 3_600_000);
  const laiks = formatLaiks(future);
  const timestamp = `${laiks.slice(0, 4)}-${laiks.slice(4, 6)}-${laiks.slice(6, 8)}T${laiks.slice(8, 10)}:00:00`;
  const rows = [
    [1, 1101], [2, 12], [3, 11], [4, 3], [5, 180],
    [6, 5], [7, 0.4], [8, 1012], [9, 78], [11, 0],
  ].map(([PARA_ID, VERTIBA]) => ({ CITY_ID: "P450", PARA_ID, DATUMS: timestamp, VERTIBA }));

  let expiredPrimary = false;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes("videscentrs.lvgmc.lv")) {
      return expiredPrimary
        ? Response.json([{
            punkts: "P450", nosaukums: "Liepāja", novads: "Liepāja",
            laiks: "202609211200", temperatura: "12", laika_apstaklu_ikona: "1101",
          }])
        : new Response("Unavailable", { status: 503 });
    }
    if (url.includes("datastore_search_sql")) {
      return Response.json({ success: true, result: { records: rows } });
    }
    if (url.includes("datastore_search")) {
      return Response.json({ success: true, result: { records: [{
        CITY_ID: "P450", NOSAUKUMS: "Liepāja", PAGASTS_NOVADS: "Liepāja",
        LAT: 56.5, LON: 21.0,
      }] } });
    }
    throw new Error(`Unexpected request: ${url}`);
  };

  const data = await getHourlyForecast("P450");
  assert.equal(data.location.name, "Liepāja");
  assert.equal(data.forecasts[0].temperature, 12);
  assert.equal(data.forecasts[0].precipitation, 0.4);
  assert.equal(data.forecasts[0].precipitationProbability, null);
  assert.equal(data.forecasts[0].cloudCover, null);
  assert.equal(data.forecasts[0].snow, null);

  expiredPrimary = true;
  const afterExpiredPrimary = await getHourlyForecast("P450");
  assert.equal(afterExpiredPrimary.forecasts[0].temperature, 12);
  assert.equal(afterExpiredPrimary.forecasts[0].time.toISOString(), data.forecasts[0].time.toISOString());
});

test("getLocationPoints uses data.gov.lv values for the requested hour", async () => {
  const time = new Date("2026-07-08T11:00:00.000Z");
  const rows = [
    [1, 1101], [2, 19], [4, 3], [5, 180],
  ].map(([PARA_ID, VERTIBA]) => ({
    CITY_ID: "P269", PARA_ID, DATUMS: "2026-07-08T14:00:00", VERTIBA,
  }));

  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes("videscentrs.lvgmc.lv")) return new Response("Unavailable", { status: 503 });
    if (url.includes("datastore_search_sql")) {
      return Response.json({ success: true, result: { records: rows } });
    }
    if (url.includes("datastore_search")) {
      return Response.json({ success: true, result: { records: [{
        CITY_ID: "P269", NOSAUKUMS: "Rīga", PAGASTS_NOVADS: "Rīga",
        LAT: 56.95, LON: 24.1,
      }] } });
    }
    throw new Error(`Unexpected request: ${url}`);
  };

  const points = await getLocationPoints(time);
  assert.equal(points.length, 1);
  assert.equal(points[0].temperature, 19);
  assert.equal(points[0].iconCode, "1101");
  assert.equal(points[0].snowCoverCm, null);
});

test("getLocationPoints reads LVĢMC snow depth", async () => {
  const time = new Date("2026-12-10T18:00:00.000Z");
  const base = {
    nosaukums: "Rīga",
    novads: "Rīga",
    lat: "56.95",
    lon: "24.10",
    temperatura: "-1",
    veja_atrums: "2",
    veja_virziens: "180",
    laika_apstaklu_ikona: "1601",
  };
  globalThis.fetch = async () =>
    Response.json([
      { ...base, punkts: "P269", sniegs: "12.4" },
      { ...base, punkts: "P28", nosaukums: "Ainaži", sniegs: null },
      { ...base, punkts: "P100", nosaukums: "Liepāja", sniegs: "-0.01" },
    ]);

  const points = await getLocationPoints(time);
  assert.equal(points.find((point) => point.id === "P269")?.snowCoverCm, 12.4);
  assert.equal(points.find((point) => point.id === "P28")?.snowCoverCm, null);
  assert.equal(points.find((point) => point.id === "P100")?.snowCoverCm, 0);
});
