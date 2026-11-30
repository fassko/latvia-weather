"use client";

import type { MouseEvent } from "react";
import {
  buildAndroidIntentUrl,
  buildAppStoreUrl,
  buildGetAppPath,
  buildPlayStoreUrl,
  type AppPromoSource,
} from "@/lib/mobile-app";
import { useMobilePlatform } from "@/lib/use-mobile-platform";
import { PhoneIcon } from "@/components/PhoneIcon";

interface AppOpenButtonProps {
  source: AppPromoSource;
  locale: string;
  openLabel: string;
  getLabel: string;
  className?: string;
}

/**
 * One button that does the right thing per device: Android Chrome opens the
 * current page in the app (falling back to Google Play), iPhones go to the
 * App Store, and anything else goes to /get-app, which lands on /apps.
 */
export function AppOpenButton({
  source,
  locale,
  openLabel,
  getLabel,
  className = "",
}: AppOpenButtonProps) {
  const platform = useMobilePlatform();

  const href =
    platform === "ios-safari" || platform === "ios-other"
      ? buildAppStoreUrl(source)
      : platform === "android-intent" || platform === "android-other"
        ? buildPlayStoreUrl(source)
        : buildGetAppPath(source, locale);

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (platform === "android-intent") {
      event.currentTarget.href = buildAndroidIntentUrl(window.location.href, `web_${source}`);
    }
  };

  return (
    <a
      href={href}
      onClick={onClick}
      className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-sky-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950 ${className}`}
    >
      <PhoneIcon />
      {platform === "android-intent" ? openLabel : getLabel}
    </a>
  );
}
