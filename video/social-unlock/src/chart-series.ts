/** Hourly LVĢMC samples behind the Temperature & precipitation chart. */

export type ChartHour = {
  hour: string;
  temp: number;
  rain: number;
  dayEn?: string;
  dayLv?: string;
};

const hour = (
  hourLabel: string,
  temp: number,
  rain = 0,
  dayEn?: string,
  dayLv?: string,
): ChartHour => ({
  hour: hourLabel,
  temp,
  rain,
  dayEn,
  dayLv,
});

/** Rīga, Thursday 1 October, every hour. Rain is 0.0 mm all day. */
export const rigaThursday: ChartHour[] = [
  hour("00", 13.2),
  hour("01", 12.8),
  hour("02", 12.5),
  hour("03", 12.1),
  hour("04", 12.0),
  hour("05", 11.9),
  hour("06", 12.3),
  hour("07", 12.4),
  hour("08", 12.6),
  hour("09", 13.2),
  hour("10", 13.6),
  hour("11", 15.4),
  hour("12", 16.3),
  hour("13", 17.3),
  hour("14", 18.2),
  hour("15", 19.3),
  hour("16", 18.6),
  hour("17", 18.1),
  hour("18", 17.2),
  hour("19", 16.0),
  hour("20", 14.8),
  hour("21", 14.1),
  hour("22", 13.6),
  hour("23", 13.2),
];

/** Rīga, Saturday–Sunday, every 3 hours. */
export const rigaWeekend: ChartHour[] = [
  hour("00", 12.1, 0, "Sat", "Se"),
  hour("03", 9.0),
  hour("06", 7.9),
  hour("09", 9.2),
  hour("12", 14.4),
  hour("15", 17.5),
  hour("18", 16.2),
  hour("21", 13.7),
  hour("00", 13.5, 0, "Sun", "Sv"),
  hour("03", 12.2),
  hour("06", 12.2),
  hour("09", 11.9),
  hour("12", 14.7),
  hour("15", 16.1),
  hour("18", 15.3),
  hour("21", 12.3),
];

/** Liepāja, Saturday–Sunday. Sunday evening is the only rain in the set. */
export const liepajaWeekend: ChartHour[] = [
  hour("00", 13.1, 0, "Sat", "Se"),
  hour("03", 12.9),
  hour("06", 12.1),
  hour("09", 13.0),
  hour("12", 16.2),
  hour("15", 15.7),
  hour("18", 14.9),
  hour("21", 14.4),
  hour("00", 13.8, 0, "Sun", "Sv"),
  hour("03", 13.7),
  hour("06", 12.9),
  hour("09", 13.5),
  hour("12", 14.9),
  hour("15", 14.8, 0.2),
  hour("18", 14.4, 0.6),
  hour("21", 14.1, 1.4),
];
