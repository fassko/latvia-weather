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
    card: "rgba(8,16,32,0.72)",
    cardBorder: "rgba(147,164,196,0.22)",
    gold: "#ffc454",
    track: "rgba(248,250,252,0.10)",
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
    card: "rgba(255,255,255,0.78)",
    cardBorder: "rgba(47,102,196,0.16)",
    gold: "#9a6408",
    track: "rgba(11,18,32,0.08)",
  },
} as const;

export type Palette = (typeof palettes)[Variant];

export const VariantContext = createContext<Variant>("dark");

export const useVariant = () => {
  const variant = useContext(VariantContext);
  return { variant, theme: palettes[variant], fontFamily };
};
