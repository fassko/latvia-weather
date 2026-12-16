import { z } from "zod";
import { type DayForecast, type DropId, type SocialDrop, tempSpan, wettestDay } from "./drop";
import type { Variant } from "./theme";

const chartHourSchema = z.object({
  hour: z.string().describe("Hour label, 00–23"),
  temp: z.number().describe("Temperature, °C"),
  rain: z.number().describe("Precipitation in this sample, mm"),
  dayEn: z.string().optional().describe("Weekend only. First hour of the day, e.g. Sat"),
  dayLv: z.string().optional().describe("Weekend only. First hour of the day, e.g. Se"),
});

export const socialSchema = z.object({
  lang: z.enum(["en", "lv"]),
  variant: z.enum(["dark", "light"]),
  scope: z.enum(["riga", "latvia"]),
  horizon: z.enum(["tomorrow", "weekend"]),
  placeEn: z.string(),
  placeLv: z.string(),
  whenEn: z.string().describe("Date line in English"),
  whenLv: z.string().describe("Date line in Latvian"),
  emoji: z.string().describe("Opening emoji for a Rīga cut"),
  low: z.number().describe("Lowest temperature on the opening card"),
  high: z.number().describe("Temperature on the opening card"),
  rainMm: z.number().describe("Rain on the opening card, mm. For Latvia, the highest daily total."),
  chartPlace: z.string().describe("City on the chart. Ignored for the Latvia weekend cut."),
  hours: z.array(chartHourSchema).describe("Chart samples, in order. Tomorrow is hourly. Weekend is every 3 hours."),
});

export type SocialFeed = z.infer<typeof socialSchema>;

export const sceneSchema = socialSchema.extend({
  scene: z.enum(["hook", "forecast", "outro"]),
});

const feedId = (feed: SocialFeed): DropId =>
  `${feed.horizon}-${feed.scope}` as DropId;

const summaryDay = (feed: SocialFeed): DayForecast => ({
  weekdayEn: "",
  weekdayLv: "",
  dateEn: "",
  dateLv: "",
  emoji: feed.emoji,
  conditionEn: "",
  conditionLv: "",
  low: feed.low,
  high: feed.high,
  rainMm: feed.rainMm,
  rainChance: 0,
  windMs: 0,
});

/** Turns a feed into the shape the scenes already read. */
export const feedToDrop = (feed: SocialFeed): SocialDrop => ({
  id: feedId(feed),
  scope: feed.scope,
  horizon: feed.horizon,
  placeEn: feed.placeEn,
  placeLv: feed.placeLv,
  whenEn: feed.whenEn,
  whenLv: feed.whenLv,
  places: [{ name: feed.placeEn, days: [summaryDay(feed)] }],
  chart: {
    place: feed.chartPlace,
    period: feed.horizon === "weekend" ? "3d" : "24h",
    hours: feed.hours,
  },
});

/** Current snapshot, flattened so a JSON file can replace it. */
export const dropToFeed = (
  drop: SocialDrop,
  lang: SocialFeed["lang"] = "en",
  variant: Variant = "dark",
): SocialFeed => {
  const span = tempSpan(drop);
  const wet = wettestDay(drop);
  return {
    lang,
    variant,
    scope: drop.scope,
    horizon: drop.horizon,
    placeEn: drop.placeEn,
    placeLv: drop.placeLv,
    whenEn: drop.whenEn,
    whenLv: drop.whenLv,
    emoji: drop.places[0].days[0].emoji,
    low: span.low,
    high: span.high,
    rainMm: wet.day.rainMm,
    chartPlace: drop.chart.place,
    hours: drop.chart.hours,
  };
};
