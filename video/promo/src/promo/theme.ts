import { loadFont } from "@remotion/google-fonts/Inter";
import { createContext, useContext } from "react";

export const { fontFamily } = loadFont("normal", {
  weights: ["400", "600", "700", "800"],
  subsets: ["latin", "latin-ext"],
});

export type Variant = "dark" | "light";

export const palettes = {
  dark: {
    brand: "#477dd8",
    brandSoft: "#7fb0ff",
    ink: "#f8fafc",
    inkMuted: "#93a4c4",
    screenBg: "#020617",
    gradient:
      "linear-gradient(160deg, #050b18 0%, #0d1b33 55%, #071021 100%)",
    bloomA:
      "radial-gradient(45% 45% at 22% 28%, rgba(71,125,216,0.42) 0%, rgba(71,125,216,0) 70%)",
    bloomB:
      "radial-gradient(40% 40% at 82% 76%, rgba(255,196,84,0.22) 0%, rgba(255,196,84,0) 70%)",
    kickerBg: "rgba(71,125,216,0.13)",
    kickerBorder: "rgba(71,125,216,0.4)",
    kickerInk: "#7fb0ff",
  },
  light: {
    brand: "#2f66c4",
    brandSoft: "#2f66c4",
    ink: "#0b1220",
    inkMuted: "#4a5b78",
    screenBg: "#ffffff",
    gradient:
      "linear-gradient(160deg, #eaf1fb 0%, #f7fafe 50%, #dfe9f8 100%)",
    bloomA:
      "radial-gradient(45% 45% at 22% 28%, rgba(71,125,216,0.20) 0%, rgba(71,125,216,0) 70%)",
    bloomB:
      "radial-gradient(40% 40% at 82% 76%, rgba(255,186,84,0.22) 0%, rgba(255,186,84,0) 70%)",
    kickerBg: "rgba(47,102,196,0.10)",
    kickerBorder: "rgba(47,102,196,0.35)",
    kickerInk: "#2f66c4",
  },
} as const;

export type Shot = { src: string; width: number; height: number };

export type Lang = "lv" | "en";

/**
 * Screenshots live in public/ as `<device>-<page>-<lang>-<theme>.png`.
 * Viewports are identical across captures, but the full-page home shots differ
 * in height per language because the copy wraps differently — hence the split.
 */
const shotSizes = {
  lv: {
    desktopHome: { width: 2880, height: 5922 },
    desktopMap: { width: 2880, height: 1800 },
    desktopChat: { width: 2880, height: 1800 },
    mobileHome: { width: 1179, height: 9630 },
    mobileMap: { width: 1179, height: 2556 },
    mobileChat: { width: 1179, height: 2556 },
  },
  en: {
    desktopHome: { width: 2880, height: 5398 },
    desktopMap: { width: 2880, height: 1800 },
    desktopChat: { width: 2880, height: 1800 },
    mobileHome: { width: 1179, height: 9564 },
    mobileMap: { width: 1179, height: 2556 },
    mobileChat: { width: 1179, height: 2556 },
  },
} as const;

const files = {
  desktopHome: "desktop-home",
  desktopMap: "desktop-map",
  desktopChat: "desktop-chat",
  mobileHome: "mobile-home",
  mobileMap: "mobile-map",
  mobileChat: "mobile-chat",
} as const;

export type Shots = Record<keyof typeof files, Shot>;

const shotsFor = (lang: Lang, variant: Variant): Shots =>
  Object.fromEntries(
    Object.entries(files).map(([key, file]) => [
      key,
      {
        src: `${file}-${lang}-${variant}.png`,
        ...shotSizes[lang][key as keyof typeof files],
      },
    ]),
  ) as Shots;

export const VariantContext = createContext<Variant>("dark");
export const LangContext = createContext<Lang>("lv");

export const useVariant = () => {
  const variant = useContext(VariantContext);
  const lang = useContext(LangContext);
  return {
    variant,
    lang,
    theme: palettes[variant],
    shots: shotsFor(lang, variant),
    fontFamily,
  };
};
