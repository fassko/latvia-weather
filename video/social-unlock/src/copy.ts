import {
  Lang,
  SocialDrop,
  formatMm,
  tempSpan,
  wettestDay,
} from "./drop";

export type SocialCopy = {
  place: string;
  when: string;
  emoji: string;
  temp: string;
  hookSub: string;
  forecastKicker: string;
  forecastTitle: string;
  chartTitle: string;
  chartTemp: string;
  chartRain: string;
  chartLow: string;
  chartHigh: string;
  rain: string;
  chance: string;
  wind: string;
  degrees: string;
  outroTitle: string;
  outroUrl: string;
  mm: string;
};

export const buildCopy = (drop: SocialDrop, lang: Lang): SocialCopy => {
  const span = tempSpan(drop);
  const lv = lang === "lv";
  const lead = drop.places[0].days[0];

  return {
    place: lv ? drop.placeLv : drop.placeEn,
    when: lv ? drop.whenLv : drop.whenEn,
    emoji: drop.scope === "latvia" ? "🌤️" : lead.emoji,
    temp: `${span.high}°`,
    hookSub: hookSub(drop, lang, span.low),
    forecastKicker: "LVĢMC",
    forecastTitle:
      drop.horizon === "tomorrow"
        ? lv
          ? "Rīt"
          : "Tomorrow"
        : lv
          ? "Nedēļas nogale"
          : "Weekend",
    chartTitle: lv ? "Temperatūra un nokrišņi" : "Temperature & precipitation",
    chartTemp: lv ? "Temperatūra" : "Temperature",
    chartRain: lv ? "Nokrišņi" : "Precipitation",
    chartLow: lv ? "Min" : "Low",
    chartHigh: lv ? "Maks" : "High",
    rain: lv ? "Lietus" : "Rain",
    chance: lv ? "Varbūtība" : "Chance",
    wind: lv ? "Vējš" : "Wind",
    degrees: lv ? "Grādi" : "Degrees",
    outroTitle:
      drop.horizon === "tomorrow"
        ? lv
          ? "Rītdiena. Jau šovakar."
          : "See tomorrow. Tonight."
        : lv
          ? "Nedēļas nogale. Jau šovakar."
          : "See the weekend. Tonight.",
    outroUrl: "latvia-weather.com",
    mm: "mm",
  };
};

const hookSub = (
  drop: SocialDrop,
  lang: Lang,
  low: number,
): string => {
  const lv = lang === "lv";
  const wet = wettestDay(drop);
  if (drop.scope === "riga" && drop.horizon === "tomorrow") {
    return lv
      ? `Līdz ${low}° · ${formatMm(wet.day.rainMm)} mm lietus`
      : `Down to ${low}° · ${formatMm(wet.day.rainMm)} mm rain`;
  }
  if (drop.scope === "riga") {
    return lv
      ? `${low}° naktī · ${formatMm(wet.day.rainMm)} mm lietus`
      : `${low}° at night · ${formatMm(wet.day.rainMm)} mm rain`;
  }
  const rain = formatMm(wet.day.rainMm);
  if (wet.day.rainMm === 0) {
    return lv ? "0.0 mm lietus" : "0.0 mm rain";
  }
  return lv ? `Līdz ${rain} mm lietus` : `Up to ${rain} mm rain`;
};

