import { getTranslations } from "next-intl/server";
import { AppQrCode } from "@/components/AppQrCode";
import { BrandMark } from "@/components/BrandMark";
import { StoreBadges } from "@/components/StoreBadges";
import { Link } from "@/i18n/navigation";
import type { AppPromoSource } from "@/lib/mobile-app";

/** Clips and posters exist in English and Latvian; Russian falls back to English. */
function screenshotPath(name: string, locale: string): string {
  return `/apps/${name}-${locale === "lv" ? "lv" : "en"}.jpg`;
}

interface AppPromoCardProps {
  locale: string;
  variant: "home" | "map" | "notFound";
  /** Forecast place for the home headline. */
  locationName?: string;
}

const VARIANTS: Record<
  AppPromoCardProps["variant"],
  { source: AppPromoSource; screenshot: string; headingId: string }
> = {
  home: { source: "home_card", screenshot: "morning-notification", headingId: "app-promo-home" },
  map: { source: "map_strip", screenshot: "map-roads", headingId: "app-promo-map" },
  notFound: {
    source: "not_found",
    screenshot: "morning-notification",
    headingId: "app-promo-not-found",
  },
};

/**
 * In-page app promotion. Store badges everywhere; on wide screens also a QR
 * code (desktop visitors can't install on the computer they're using) and an
 * app screenshot. Sits in the page flow, so it needs no dismiss state.
 */
export async function AppPromoCard({ locale, variant, locationName }: AppPromoCardProps) {
  const t = await getTranslations({ locale, namespace: "appPromo" });
  const tFooter = await getTranslations({ locale, namespace: "footer" });
  const { source, screenshot, headingId } = VARIANTS[variant];

  const title =
    variant === "notFound"
      ? t("notFoundTitle")
      : variant === "home" && locationName
        ? t("homeTitle", { location: locationName })
        : t("mapTitle");
  const body =
    variant === "notFound"
      ? t("notFoundBody")
      : variant === "home"
        ? t("homeBody")
        : t("mapBody");
  const points =
    variant === "map"
      ? null
      : [t("pointMorning"), t("pointWidgets"), t("pointWarnings")];

  return (
    <section
      aria-labelledby={headingId}
      className="relative overflow-hidden rounded-2xl border border-sky-200/70 bg-gradient-to-br from-sky-50 via-white to-white shadow-sm dark:border-sky-900/60 dark:from-sky-950/60 dark:via-slate-900 dark:to-slate-900"
    >
      <div className="flex items-stretch gap-6 p-4 sm:p-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <BrandMark size={32} className="h-8 w-8 shadow-sm" />
            <p className="text-xs font-semibold tracking-wide text-sky-700 uppercase dark:text-sky-300">
              {t("eyebrow")}
            </p>
          </div>
          <h2
            id={headingId}
            className="mt-3 text-lg font-bold tracking-tight text-balance text-slate-900 sm:text-xl dark:text-slate-100"
          >
            {title}
          </h2>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-pretty text-slate-600 dark:text-slate-300">
            {body}
          </p>
          {points ? (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {points.map((point) => (
                <li
                  key={point}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-950/60 dark:text-slate-200 dark:ring-slate-700"
                >
                  <CheckIcon />
                  {point}
                </li>
              ))}
            </ul>
          ) : null}
          <StoreBadges
            className="mt-4"
            source={source}
            appStoreLabel={tFooter("appStoreAria")}
            appStoreBadgeLine1={tFooter("appStoreBadgeLine1")}
            appStoreBadgeLine2={tFooter("appStoreBadgeLine2")}
            playStoreLabel={tFooter("playStoreAria")}
            playStoreBadgeLine1={tFooter("playStoreBadgeLine1")}
            playStoreBadgeLine2={tFooter("playStoreBadgeLine2")}
          />
          <Link
            href="/apps"
            className="mt-3 inline-flex text-sm font-semibold text-sky-700 underline-offset-2 hover:underline dark:text-sky-300"
          >
            {t("learnMore")} →
          </Link>
        </div>

        <div className="hidden shrink-0 flex-col items-center justify-center gap-2 lg:flex">
          <AppQrCode
            source={source}
            locale={locale}
            label={t("qrAlt")}
            className="h-32 w-32"
          />
          <p className="max-w-32 text-center text-xs text-slate-500 dark:text-slate-400">
            {t("qrCaption")}
          </p>
        </div>

        <div className="relative -mb-6 hidden w-36 shrink-0 self-end md:block">
          {/* eslint-disable-next-line @next/next/no-img-element -- small static poster from /public/apps */}
          <img
            src={screenshotPath(screenshot, locale)}
            alt=""
            width={480}
            height={854}
            loading="lazy"
            decoding="async"
            className="h-56 w-full rounded-t-[1.5rem] object-cover object-top shadow-lg ring-1 ring-slate-900/10 dark:ring-white/10"
          />
        </div>
      </div>
    </section>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="currentColor"
      className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400"
    >
      <path
        fillRule="evenodd"
        d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z"
        clipRule="evenodd"
      />
    </svg>
  );
}
