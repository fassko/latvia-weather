import { createColorScale, type ColorStop } from "@/lib/weather/map-field";

/**
 * Snow cover layer numbers for the map. The values are LVĢMC `sniegs`: snow
 * depth on the ground in cm, not snowfall. The wash interpolates each place's
 * depth with the bare places' zeros included. The iOS app copies these, so
 * keep them in sync.
 */

/** Overlay opacity of the snow wash. */
export const SNOW_FIELD_OPACITY = 0.7;
/** Below this many cm a cell is transparent; it's also what counts as "snow cover" for the note. */
export const SNOW_FIELD_MIN_CM = 0.5;
/** From this many cm a chip shows the depth instead of `0`. */
export const SNOW_CHIP_MIN_CM = 0.1;

/** Colour stops (cm of snow on the ground), lightest first. */
export const SNOW_FIELD_STOPS: ReadonlyArray<ColorStop> = [
  { value: 0.5, color: "#e0f2fe" },
  { value: 2, color: "#bae6fd" },
  { value: 5, color: "#7dd3fc" },
  { value: 10, color: "#38bdf8" },
  { value: 20, color: "#818cf8" },
  { value: 40, color: "#a78bfa" },
  { value: 80, color: "#c084fc" },
];

/** cm marked on the legend bar. */
export const SNOW_LEGEND_TICKS_CM = [1, 5, 20, 50];

// Log-spaced like rain, so a few cm aren't squeezed into a sliver.
const snowScale = createColorScale(SNOW_FIELD_STOPS, "log");

export function snowFieldColor(cm: number): [number, number, number] {
  return snowScale.color(cm);
}

export function snowFieldGradientCss(): string {
  return snowScale.gradientCss();
}

export function snowFieldLegendPosition(cm: number): number {
  return snowScale.position(cm);
}

/**
 * Pixel alpha for a snow cell: 0 below 0.5 cm, otherwise the field's fade
 * alpha × min(1, 0.45 + cm / 10), so a dusting stays light.
 */
export function snowFieldAlpha(cm: number, fadeAlpha: number): number {
  if (!(cm >= SNOW_FIELD_MIN_CM)) return 0;
  return fadeAlpha * Math.min(1, 0.45 + cm / 10);
}

/**
 * Snow depth as LVĢMC writes it: one decimal under 1 cm (`0.4 cm`), whole
 * centimetres from 1 cm (`12 cm`). Null when the depth is unknown.
 */
export function formatSnowDepth(cm: number | null | undefined): string | null {
  if (cm == null || !Number.isFinite(cm)) return null;
  if (cm < 1) {
    const tenths = Math.round(cm * 10) / 10;
    return `${tenths < 1 ? tenths.toFixed(1) : "1"} cm`;
  }
  return `${Math.round(cm)} cm`;
}

export interface SnowChipInput {
  snowCoverCm?: number | null;
}

export type SnowChip =
  | { kind: "depth"; text: string; cm: number }
  | { kind: "none"; text: string }
  | { kind: "unknown"; text: string };

/**
 * A place's snow label: the depth from 0.1 cm, else `0`, or `—` when the
 * source has no snow depth (the data.gov.lv fallback).
 */
export function snowChip(point: SnowChipInput): SnowChip {
  const cm = point.snowCoverCm;
  if (cm == null || !Number.isFinite(cm)) return { kind: "unknown", text: "—" };
  if (cm >= SNOW_CHIP_MIN_CM) {
    return { kind: "depth", text: formatSnowDepth(cm) ?? "", cm };
  }
  return { kind: "none", text: "0" };
}

/** Whether any place has snow cover the wash would show at this hour. */
export function hasAnySnowCover(points: ReadonlyArray<SnowChipInput>): boolean {
  return points.some((point) => (point.snowCoverCm ?? 0) >= SNOW_FIELD_MIN_CM);
}

/** Whether any place has a snow depth at all (false on the data.gov.lv fallback). */
export function hasSnowData(points: ReadonlyArray<SnowChipInput>): boolean {
  return points.some((point) => point.snowCoverCm != null);
}
