import { getConditionKey, getWindDirection } from "./parse";
import { getWeatherSummaryParts } from "./summary";
import { getSunTimes } from "./sun";
import { formatLatviaTime } from "./timezone";
import type { HourlyForecast, WeatherLocation } from "./types";

export type SummaryLocale = "en" | "lv" | "ru";

/** Hours of forecast the model sees: enough for "rain from 15:00" or "clearing tonight", not the whole week. */
export const SUMMARY_HOURS = 12;

/** Longest summary the app's header shows comfortably on a phone. */
export const MAX_SUMMARY_LENGTH = 160;

export interface SummaryHour {
  time: string;
  isNight: boolean;
  condition: string;
  temperature: number;
  feelsLike: number;
  precipitationMm: number;
  /** Snowfall during this hour (cm). */
  snowCm: number | null;
  /** Snow depth on the ground (cm); not falling snow. */
  snowCoverCm: number | null;
  precipitationProbability: number | null;
  thunderProbability: number;
  windSpeed: number;
  windGust: number;
  windDirection: string;
  cloudCover: number | null;
}

export interface SummaryContext {
  location: string;
  nowLocalTime: string;
  isNightNow: boolean;
  sunrise: string | null;
  sunset: string | null;
  hours: SummaryHour[];
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function isNightAt(time: Date, lat: number, lon: number): boolean {
  const sun = getSunTimes(time, lat, lon);
  if (!sun) return false;
  return time < sun.sunrise || time >= sun.sunset;
}

/**
 * The forecast the model writes the summary from: the current hour and the next ones, with day/night worked out
 * from the location's sunrise and sunset so the model never has to guess whether "sunny" makes sense.
 */
export function buildSummaryContext(
  location: WeatherLocation,
  forecasts: readonly HourlyForecast[],
  now: Date,
): SummaryContext {
  const currentHourStart = now.getTime() - (now.getTime() % 3_600_000);
  const hours = forecasts
    .filter((hour) => hour.time.getTime() >= currentHourStart)
    .slice(0, SUMMARY_HOURS);
  const sun = getSunTimes(now, location.lat, location.lon);

  return {
    location: location.name,
    nowLocalTime: formatLatviaTime(now, "HH:mm"),
    isNightNow: isNightAt(now, location.lat, location.lon),
    sunrise: sun ? formatLatviaTime(sun.sunrise, "HH:mm") : null,
    sunset: sun ? formatLatviaTime(sun.sunset, "HH:mm") : null,
    hours: hours.map((hour) => ({
      time: formatLatviaTime(hour.time, "HH:mm"),
      isNight: isNightAt(hour.time, location.lat, location.lon),
      condition: getConditionKey(hour.iconCode),
      temperature: round(hour.temperature),
      feelsLike: round(hour.feelsLike),
      precipitationMm: round(hour.precipitation),
      snowCm: hour.snow === null ? null : round(hour.snow),
      snowCoverCm: hour.snowCoverCm === null ? null : round(hour.snowCoverCm),
      precipitationProbability: hour.precipitationProbability === null
        ? null : Math.round(hour.precipitationProbability),
      thunderProbability: Math.round(hour.thunderProbability),
      windSpeed: round(hour.windSpeed),
      windGust: round(hour.windGust),
      windDirection: getWindDirection(hour.windDirection),
      cloudCover: hour.cloudCover === null ? null : Math.round(hour.cloudCover),
    })),
  };
}

const LANGUAGE_INSTRUCTIONS: Record<SummaryLocale, string> = {
  en: "Write in English.",
  lv: "Write in Latvian only, with natural Latvian phrasing. Do not mix in English words.",
  ru: "Write in Russian only, with natural Russian phrasing. Do not mix in English or Latvian words.",
};

export function getSummaryInstructions(locale: SummaryLocale): string {
  return [
    "You write the one-line weather summary shown under the temperature in a Latvian weather app.",
    "Use only the forecast JSON you are given; it is the source of truth. Never invent weather.",
    "snowCm is snowfall during that hour; snowCoverCm is snow already on the ground. Never describe snowCoverCm as falling snow.",
    `Write one or two short sentences, at most ${MAX_SUMMARY_LENGTH} characters in total.`,
    "Always finish the last sentence with a full stop. Never stop mid-phrase.",
    "Describe what it is like now, then the most useful change in the coming hours with its local time (for example rain starting, wind picking up, clearing, a temperature drop), then a short practical tip.",
    "Respect isNightNow and each hour's isNight: at night never mention sun or sunshine, and talk about tonight or the night instead of the day.",
    "Mention the temperature only if it adds something, and never repeat the exact current temperature, which the app already shows.",
    "Use 24-hour local times like 15:00. Do not mention the location name, the data source, or that you are an AI.",
    "Plain text only: no Markdown, no emoji, no quotation marks, no line breaks.",
    LANGUAGE_INSTRUCTIONS[locale],
  ].join(" ");
}

const NIGHT_ADVICE: Record<string, string> = { mild: "mildNight", warm: "warmNight", hot: "hotNight" };

/**
 * Translation keys under `summary.*` for the rule-based sentence used when the model is unavailable. Day or night
 * comes from sunrise and sunset rather than the LVĢMC icon, whose night variant lags behind sunset.
 */
export function getFallbackSummaryKeys(
  current: HourlyForecast,
  isNight: boolean,
): { conditionKey: string; adviceKey: string } {
  const parts = getWeatherSummaryParts(current);
  let conditionKey: string = parts.conditionKey;
  if (conditionKey === "clearDay" || conditionKey === "clearNight") {
    conditionKey = isNight ? "clearNight" : "clearDay";
  } else if (conditionKey === "partlyCloudy" && isNight) {
    conditionKey = "partlyCloudyNight";
  }
  const adviceKey = isNight ? (NIGHT_ADVICE[parts.adviceKey] ?? parts.adviceKey) : parts.adviceKey;

  return { conditionKey, adviceKey };
}

/** Index of the final `.` / `!` / `?` that ends a sentence, or -1 when none is long enough to keep. */
function lastSentenceEndIndex(text: string): number {
  const fromBreak = Math.max(text.lastIndexOf(". "), text.lastIndexOf("! "), text.lastIndexOf("? "));
  if (fromBreak >= 0) return fromBreak;
  return /[.!?]$/.test(text) ? text.length - 1 : -1;
}

/**
 * Planning text instead of a summary, which reasoning models sometimes write as their answer: talk about the app, the
 * user, the rules or the input ("should not repeat exact current temperature (which is shown in app). So we can say
 * "chilly""), or quoted words, which a summary never has since the instructions forbid quotation marks. Checked on the
 * whole reply before it's shortened, since the planning can follow a good first sentence.
 */
const REASONING_PATTERNS = [
  /\b(the|in) app\b/i,
  /\bthe user\b/i,
  /\binstructions?\b/i,
  /\bJSON\b/,
  /\b(isNight|isNightNow|snowCm|snowCoverCm)\b/,
  /\b(we|I) (can|could|should|need to|must|will)\b/i,
  /\blet me\b/i,
  /\bcharacters?\b/i,
  /\(which\b/i,
  /lietotn|instrukcij/i,
  /приложени|инструкци|пользовател/i,
  /\S["“”]\S|["“][^"“”]+["”]/,
];

export function looksLikeReasoning(text: string): boolean {
  const inner = text.trim().replace(/^["'“”«»]+|["'“”«»]+$/g, "");
  return REASONING_PATTERNS.some((pattern) => pattern.test(inner));
}

/**
 * Strips whatever formatting the model adds anyway and caps the length so the header layout holds.
 * Returns "" when the model stopped mid-phrase with no complete sentence, so the route can fall back
 * to the rule-based line instead of showing a cut-off summary (common with Latvian/Russian token use).
 */
export function cleanSummary(text: string): string {
  // Reasoning models put their planning in <think> tags; an unclosed tag means the answer never came.
  const withoutThinking = text.replace(/<think>[\s\S]*?<\/think>/gi, "");
  if (/<\/?think>/i.test(withoutThinking) || looksLikeReasoning(withoutThinking)) return "";

  let summary = withoutThinking
    .replace(/[*_`#>]/g, "")
    .replace(/^["'“”«»]+|["'“”«»]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (summary.length > MAX_SUMMARY_LENGTH) {
    const cut = summary.slice(0, MAX_SUMMARY_LENGTH);
    const sentenceEnd = lastSentenceEndIndex(cut);
    summary =
      sentenceEnd > 40
        ? cut.slice(0, sentenceEnd + 1)
        : `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`;
  }

  // maxOutputTokens can stop the model mid-clause even under the character cap.
  if (summary && !/[.!?…]$/.test(summary)) {
    const sentenceEnd = lastSentenceEndIndex(summary);
    if (sentenceEnd > 40) return summary.slice(0, sentenceEnd + 1);
    return "";
  }

  return summary;
}
