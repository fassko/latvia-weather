"use client";

import { useSyncExternalStore } from "react";
import { detectMobilePlatform, type MobilePlatform } from "@/lib/mobile-app";

const noopSubscribe = () => () => {};

/** Device platform on the client; `"other"` during SSR and hydration. */
export function useMobilePlatform(): MobilePlatform {
  return useSyncExternalStore(
    noopSubscribe,
    () => detectMobilePlatform(navigator.userAgent, navigator.maxTouchPoints),
    () => "other",
  );
}
