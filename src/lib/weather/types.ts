export interface HourlyForecastRaw {
  punkts: string;
  nosaukums: string;
  novads: string;
  laiks: string;
  temperatura: string;
  veja_atrums: string;
  veja_virziens: string;
  brazmas: string;
  nokrisni_1h: string;
  relativais_mitrums: string;
  laika_apstaklu_ikona: string;
  spiediens: string;
  sajutu_temperatura: string;
  sniegs: string | null;
  makoni: string;
  nokrisnu_varbutiba: string;
  uvi_indekss: string | null;
  perkons: string;
}

export interface HourlyForecast {
  time: Date;
  temperature: number;
  feelsLike: number;
  precipitation: number;
  /** Snowfall during this hour (cm): positive change in snow cover vs previous hour. */
  snow: number | null;
  /** Raw LVĢMC `sniegs`: snow depth on the ground (cm). Repeats every hour; never sum. */
  snowCoverCm: number | null;
  humidity: number;
  windSpeed: number;
  windGust: number;
  windDirection: number;
  pressure: number;
  cloudCover: number | null;
  iconCode: string;
  precipitationProbability: number | null;
  uvIndex: number | null;
  thunderProbability: number;
}

export interface WeatherLocation {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
}

export interface WeatherPointForecastRaw {
  punkts: string;
  svars: number;
  nosaukums: string;
  novads: string;
  lon: string;
  lat: string;
  temperatura: string;
  veja_atrums: string;
  veja_virziens: string;
  brazmas: string;
  nokrisni_1h: string;
  relativais_mitrums: string;
  laika_apstaklu_ikona: string;
  spiediens: string;
  sajutu_temperatura: string;
  sniegs: string | null;
  makoni: string;
  nokrisnu_varbutiba: string;
  uvi_indekss: string;
  perkons: string;
}

export interface WeatherLocationPoint extends WeatherLocation {
  temperature: number;
  windSpeed: number;
  windDirection: number;
  iconCode: string;
  // The fields below are for the map; not every source of places has them.
  windGust?: number;
  /** mm in the hour. */
  precipitation?: number;
  /** Percent, or null when the source doesn't have it. */
  precipitationProbability?: number | null;
  /** LVĢMC `sniegs`: snow depth on the ground (cm), or null when the source doesn't have it. */
  snowCoverCm?: number | null;
  /** LVĢMC's place ranking: 0 is Rīga, 1 the other big cities, up to 5 for villages. Null when unknown. */
  rank?: number | null;
  source?: "data.gov.lv";
}

export type WeatherWarningLevel = "yellow" | "orange" | "red" | "unknown";

export interface WeatherWarning {
  id: string;
  textLv: string;
  textEn: string;
  type: string;
  color: string;
  level: WeatherWarningLevel;
  iconCode: string;
  regions: string[];
  regionNamesLv?: string[];
  regionNamesEn?: string[];
  isStale?: boolean;
}

export interface WeatherAlarmPolygon {
  id: string;
  warningNo: string;
  level: WeatherWarningLevel;
  intensityLv: string;
  intensityEn: string;
  regionsLv: string;
  regionsEn: string;
  phenomenonLv: string;
  phenomenonEn: string;
  timeFrom: string;
  timeTill: string;
  textLv: string;
  textEn: string;
  risksLv: string;
  risksEn: string;
  municipalityNamesLv: string[];
  municipalityNamesEn: string[];
  rings: [number, number][][];
  isStale?: boolean;
}

export interface WeatherData {
  location: WeatherLocation;
  forecasts: HourlyForecast[];
  fetchedAt: Date;
  isStale?: boolean;
}
