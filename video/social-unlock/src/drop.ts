import {
  type ChartHour,
  liepajaWeekend,
  rigaThursday,
  rigaWeekend as rigaWeekendHours,
} from "./chart-series";

/**
 * Evening social drop.
 *
 * Snapshot baked into data/*.json. Edit those files to feed a new evening.
 * Rain totals use the same daily sum as latvia-weather.com (LVĢMC).
 *
 * Snapshot: 30 September 2026, 17:17 Europe/Riga.
 * Rīga daily cards match https://latvia-weather.com/en
 */

export type DropId =
  | "tomorrow-riga"
  | "weekend-riga"
  | "tomorrow-latvia"
  | "weekend-latvia";

export type Lang = "en" | "lv";

export type DayForecast = {
  weekdayEn: string;
  weekdayLv: string;
  dateEn: string;
  dateLv: string;
  emoji: string;
  conditionEn: string;
  conditionLv: string;
  low: number;
  high: number;
  /** Daily rain, millimetres, one decimal — same sum the website shows. */
  rainMm: number;
  rainChance: number;
  /** Peak wind that day, m/s. */
  windMs: number;
};

export type PlaceForecast = {
  name: string;
  days: DayForecast[];
};

export type ChartSeries = {
  place: string;
  /** Matches the site's 24h / 3-day switch. */
  period: "24h" | "3d";
  hours: ChartHour[];
};

export type SocialDrop = {
  id: DropId;
  scope: "riga" | "latvia";
  horizon: "tomorrow" | "weekend";
  placeEn: string;
  placeLv: string;
  whenEn: string;
  whenLv: string;
  places: PlaceForecast[];
  chart: ChartSeries;
};

const rigaTomorrow: DayForecast = {
  weekdayEn: "Thursday",
  weekdayLv: "Ceturtdiena",
  dateEn: "1 October",
  dateLv: "1. oktobris",
  emoji: "⛅",
  conditionEn: "Partly cloudy",
  conditionLv: "Daļēji mākoņains",
  low: 12,
  high: 19,
  rainMm: 0,
  rainChance: 0,
  windMs: 3.8,
};

const rigaWeekend: DayForecast[] = [
  {
    weekdayEn: "Saturday",
    weekdayLv: "Sestdiena",
    dateEn: "3 October",
    dateLv: "3. oktobris",
    emoji: "☀️",
    conditionEn: "Clear",
    conditionLv: "Skaidrs",
    low: 8,
    high: 18,
    rainMm: 0,
    rainChance: 7,
    windMs: 2.8,
  },
  {
    weekdayEn: "Sunday",
    weekdayLv: "Svētdiena",
    dateEn: "4 October",
    dateLv: "4. oktobris",
    emoji: "☁️",
    conditionEn: "Cloudy",
    conditionLv: "Mākoņains",
    low: 12,
    high: 16,
    rainMm: 0,
    rainChance: 27,
    windMs: 3.1,
  },
];

const liepaja: DayForecast[] = [
  {
    weekdayEn: "Thursday",
    weekdayLv: "Ceturtdiena",
    dateEn: "1 October",
    dateLv: "1. oktobris",
    emoji: "☀️",
    conditionEn: "Clear",
    conditionLv: "Skaidrs",
    low: 11,
    high: 19,
    rainMm: 0,
    rainChance: 0,
    windMs: 4.6,
  },
  {
    weekdayEn: "Friday",
    weekdayLv: "Piektdiena",
    dateEn: "2 October",
    dateLv: "2. oktobris",
    emoji: "☀️",
    conditionEn: "Clear",
    conditionLv: "Skaidrs",
    low: 10,
    high: 19,
    rainMm: 0,
    rainChance: 0,
    windMs: 4.4,
  },
  {
    weekdayEn: "Saturday",
    weekdayLv: "Sestdiena",
    dateEn: "3 October",
    dateLv: "3. oktobris",
    emoji: "☁️",
    conditionEn: "Cloudy",
    conditionLv: "Mākoņains",
    low: 12,
    high: 16,
    rainMm: 0,
    rainChance: 13,
    windMs: 4,
  },
  {
    weekdayEn: "Sunday",
    weekdayLv: "Svētdiena",
    dateEn: "4 October",
    dateLv: "4. oktobris",
    emoji: "🌧️",
    conditionEn: "Rain",
    conditionLv: "Lietus",
    low: 13,
    high: 15,
    rainMm: 2.2,
    rainChance: 43,
    windMs: 6.5,
  },
];

const ventspils: DayForecast[] = [
  {
    weekdayEn: "Thursday",
    weekdayLv: "Ceturtdiena",
    dateEn: "1 October",
    dateLv: "1. oktobris",
    emoji: "☀️",
    conditionEn: "Clear",
    conditionLv: "Skaidrs",
    low: 11,
    high: 20,
    rainMm: 0,
    rainChance: 0,
    windMs: 4.1,
  },
  {
    weekdayEn: "Friday",
    weekdayLv: "Piektdiena",
    dateEn: "2 October",
    dateLv: "2. oktobris",
    emoji: "☀️",
    conditionEn: "Clear",
    conditionLv: "Skaidrs",
    low: 9,
    high: 19,
    rainMm: 0,
    rainChance: 0,
    windMs: 4,
  },
  {
    weekdayEn: "Saturday",
    weekdayLv: "Sestdiena",
    dateEn: "3 October",
    dateLv: "3. oktobris",
    emoji: "☁️",
    conditionEn: "Cloudy",
    conditionLv: "Mākoņains",
    low: 11,
    high: 16,
    rainMm: 0,
    rainChance: 10,
    windMs: 3.4,
  },
  {
    weekdayEn: "Sunday",
    weekdayLv: "Svētdiena",
    dateEn: "4 October",
    dateLv: "4. oktobris",
    emoji: "🌧️",
    conditionEn: "Rain",
    conditionLv: "Lietus",
    low: 12,
    high: 15,
    rainMm: 1.2,
    rainChance: 39,
    windMs: 6.3,
  },
];

const valmiera: DayForecast[] = [
  {
    weekdayEn: "Thursday",
    weekdayLv: "Ceturtdiena",
    dateEn: "1 October",
    dateLv: "1. oktobris",
    emoji: "⛅",
    conditionEn: "Partly cloudy",
    conditionLv: "Daļēji mākoņains",
    low: 9,
    high: 17,
    rainMm: 0,
    rainChance: 1,
    windMs: 2.2,
  },
  {
    weekdayEn: "Friday",
    weekdayLv: "Piektdiena",
    dateEn: "2 October",
    dateLv: "2. oktobris",
    emoji: "☁️",
    conditionEn: "Cloudy",
    conditionLv: "Mākoņains",
    low: 6,
    high: 17,
    rainMm: 0,
    rainChance: 0,
    windMs: 1.5,
  },
  {
    weekdayEn: "Saturday",
    weekdayLv: "Sestdiena",
    dateEn: "3 October",
    dateLv: "3. oktobris",
    emoji: "⛅",
    conditionEn: "Partly cloudy",
    conditionLv: "Daļēji mākoņains",
    low: 7,
    high: 18,
    rainMm: 0,
    rainChance: 7,
    windMs: 2.2,
  },
  {
    weekdayEn: "Sunday",
    weekdayLv: "Svētdiena",
    dateEn: "4 October",
    dateLv: "4. oktobris",
    emoji: "⛅",
    conditionEn: "Partly cloudy",
    conditionLv: "Daļēji mākoņains",
    low: 11,
    high: 16,
    rainMm: 0,
    rainChance: 31,
    windMs: 3.4,
  },
];

const daugavpils: DayForecast[] = [
  {
    weekdayEn: "Thursday",
    weekdayLv: "Ceturtdiena",
    dateEn: "1 October",
    dateLv: "1. oktobris",
    emoji: "☁️",
    conditionEn: "Overcast",
    conditionLv: "Apmācies",
    low: 8,
    high: 18,
    rainMm: 0,
    rainChance: 9,
    windMs: 1.8,
  },
  {
    weekdayEn: "Friday",
    weekdayLv: "Piektdiena",
    dateEn: "2 October",
    dateLv: "2. oktobris",
    emoji: "☁️",
    conditionEn: "Cloudy",
    conditionLv: "Mākoņains",
    low: 6,
    high: 17,
    rainMm: 0,
    rainChance: 0,
    windMs: 1.4,
  },
  {
    weekdayEn: "Saturday",
    weekdayLv: "Sestdiena",
    dateEn: "3 October",
    dateLv: "3. oktobris",
    emoji: "☀️",
    conditionEn: "Clear",
    conditionLv: "Skaidrs",
    low: 6,
    high: 18,
    rainMm: 0,
    rainChance: 0,
    windMs: 2,
  },
  {
    weekdayEn: "Sunday",
    weekdayLv: "Svētdiena",
    dateEn: "4 October",
    dateLv: "4. oktobris",
    emoji: "🌧️",
    conditionEn: "Rain",
    conditionLv: "Lietus",
    low: 9,
    high: 15,
    rainMm: 0.4,
    rainChance: 25,
    windMs: 3,
  },
];

const rezekne: DayForecast[] = [
  {
    weekdayEn: "Thursday",
    weekdayLv: "Ceturtdiena",
    dateEn: "1 October",
    dateLv: "1. oktobris",
    emoji: "☀️",
    conditionEn: "Clear",
    conditionLv: "Skaidrs",
    low: 7,
    high: 16,
    rainMm: 0,
    rainChance: 6,
    windMs: 2.7,
  },
  {
    weekdayEn: "Friday",
    weekdayLv: "Piektdiena",
    dateEn: "2 October",
    dateLv: "2. oktobris",
    emoji: "☁️",
    conditionEn: "Cloudy",
    conditionLv: "Mākoņains",
    low: 3,
    high: 16,
    rainMm: 0,
    rainChance: 0,
    windMs: 2.5,
  },
  {
    weekdayEn: "Saturday",
    weekdayLv: "Sestdiena",
    dateEn: "3 October",
    dateLv: "3. oktobris",
    emoji: "☀️",
    conditionEn: "Clear",
    conditionLv: "Skaidrs",
    low: 6,
    high: 17,
    rainMm: 0,
    rainChance: 1,
    windMs: 1.9,
  },
  {
    weekdayEn: "Sunday",
    weekdayLv: "Svētdiena",
    dateEn: "4 October",
    dateLv: "4. oktobris",
    emoji: "🌧️",
    conditionEn: "Rain",
    conditionLv: "Lietus",
    low: 9,
    high: 14,
    rainMm: 0.6,
    rainChance: 32,
    windMs: 2.9,
  },
];

const weekendDays = (days: DayForecast[]) =>
  days.filter((item) => item.weekdayEn === "Saturday" || item.weekdayEn === "Sunday");

const day = (days: DayForecast[], weekdayEn: string) => {
  const found = days.find((item) => item.weekdayEn === weekdayEn);
  if (!found) {
    throw new Error(`Missing ${weekdayEn}`);
  }
  return found;
};

export const drops: Record<DropId, SocialDrop> = {
  "tomorrow-riga": {
    id: "tomorrow-riga",
    scope: "riga",
    horizon: "tomorrow",
    placeEn: "Rīga",
    placeLv: "Rīga",
    whenEn: "Thursday, 1 October",
    whenLv: "Ceturtdiena, 1. oktobris",
    places: [{ name: "Rīga", days: [rigaTomorrow] }],
    chart: { place: "Rīga", period: "24h", hours: rigaThursday },
  },
  "weekend-riga": {
    id: "weekend-riga",
    scope: "riga",
    horizon: "weekend",
    placeEn: "Rīga",
    placeLv: "Rīga",
    whenEn: "Saturday – Sunday",
    whenLv: "Sestdiena – svētdiena",
    places: [{ name: "Rīga", days: rigaWeekend }],
    chart: { place: "Rīga", period: "3d", hours: rigaWeekendHours },
  },
  "tomorrow-latvia": {
    id: "tomorrow-latvia",
    scope: "latvia",
    horizon: "tomorrow",
    placeEn: "Latvia",
    placeLv: "Latvija",
    whenEn: "Thursday, 1 October",
    whenLv: "Ceturtdiena, 1. oktobris",
    places: [
      { name: "Rīga", days: [rigaTomorrow] },
      { name: "Ventspils", days: [day(ventspils, "Thursday")] },
      { name: "Liepāja", days: [day(liepaja, "Thursday")] },
      { name: "Valmiera", days: [day(valmiera, "Thursday")] },
      { name: "Rēzekne", days: [day(rezekne, "Thursday")] },
      { name: "Daugavpils", days: [day(daugavpils, "Thursday")] },
    ],
    chart: { place: "Rīga", period: "24h", hours: rigaThursday },
  },
  "weekend-latvia": {
    id: "weekend-latvia",
    scope: "latvia",
    horizon: "weekend",
    placeEn: "Latvia",
    placeLv: "Latvija",
    whenEn: "Saturday – Sunday",
    whenLv: "Sestdiena – svētdiena",
    places: [
      { name: "Rīga", days: weekendDays(rigaWeekend) },
      { name: "Ventspils", days: weekendDays(ventspils) },
      { name: "Liepāja", days: weekendDays(liepaja) },
      { name: "Valmiera", days: weekendDays(valmiera) },
      { name: "Rēzekne", days: weekendDays(rezekne) },
      { name: "Daugavpils", days: weekendDays(daugavpils) },
    ],
    chart: { place: "Liepāja", period: "3d", hours: liepajaWeekend },
  },
};

export const getDrop = (id: DropId) => drops[id];

export type Wettest = {
  city: string;
  day: DayForecast;
};

export const wettestDay = (drop: SocialDrop): Wettest => {
  let best: Wettest = {
    city: drop.places[0].name,
    day: drop.places[0].days[0],
  };
  for (const place of drop.places) {
    for (const forecast of place.days) {
      if (forecast.rainMm > best.day.rainMm) {
        best = { city: place.name, day: forecast };
      }
    }
  }
  return best;
};

export const tempSpan = (drop: SocialDrop) => {
  const days = drop.places.flatMap((place) => place.days);
  return {
    low: Math.min(...days.map((item) => item.low)),
    high: Math.max(...days.map((item) => item.high)),
  };
};

export const formatMm = (mm: number) => mm.toFixed(1);
