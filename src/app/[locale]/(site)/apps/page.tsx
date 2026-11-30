import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppQrCode } from "@/components/AppQrCode";
import { BrandMark } from "@/components/BrandMark";
import { FeatureClip } from "@/components/FeatureClip";
import { LegalLinks } from "@/components/LegalLinks";
import { MAIN_CONTENT_ID } from "@/components/SkipToContent";
import { StoreBadges } from "@/components/StoreBadges";
import { TopNav } from "@/components/TopNav";
import {
  buildLanguageAlternates,
  buildLocalePageUrl,
} from "@/lib/seo/alternates";
import { getBcp47Tag, getOgLocale } from "@/lib/locale";
import { APP_STORE_URL, PLAY_STORE_URL } from "@/lib/mobile-app";
import { getSiteUrl } from "@/lib/site";

interface AppsPageProps {
  params: Promise<{ locale: string }>;
}

/** Message key under `apps.features` → clip basename in /public/apps. */
const FEATURE_CLIPS = {
  header: "header",
  hourly: "hourly",
  graph: "graph",
  tenDay: "ten-day",
  mapTemperature: "map-temperature",
  mapWind: "map-wind",
  mapPrecipitation: "map-precipitation",
  mapRoads: "map-roads",
  assistant: "assistant",
  sharePhoto: "share-photo",
  widgets: "widgets",
  morningNotification: "morning-notification",
  favourites: "favourites",
} as const;

type FeatureKey = keyof typeof FEATURE_CLIPS;

const SECTIONS: { id: string; features: FeatureKey[] }[] = [
  { id: "forecast", features: ["hourly", "graph", "tenDay"] },
  {
    id: "map",
    features: ["mapTemperature", "mapWind", "mapPrecipitation", "mapRoads"],
  },
  {
    id: "more",
    features: [
      "widgets",
      "morningNotification",
      "favourites",
      "assistant",
      "sharePhoto",
    ],
  },
];

/** Clips are recorded in English and Latvian; Russian visitors get English. */
function clipLanguage(locale: string): "en" | "lv" {
  return locale === "lv" ? "lv" : "en";
}

function clipSources(feature: FeatureKey, locale: string) {
  const base = `/apps/${FEATURE_CLIPS[feature]}-${clipLanguage(locale)}`;
  return { src: `${base}.mp4`, poster: `${base}.jpg` };
}

export async function generateMetadata({
  params,
}: AppsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "apps" });
  const tMetadata = await getTranslations({ locale, namespace: "metadata" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  const pageUrl = buildLocalePageUrl(locale, "/apps");

  return {
    title,
    description,
    alternates: {
      canonical: pageUrl,
      languages: buildLanguageAlternates("/apps"),
    },
    openGraph: {
      title,
      description,
      url: pageUrl,
      siteName: tMetadata("siteTitle"),
      locale: getOgLocale(locale),
      type: "website",
    },
  };
}

export default async function AppsPage({ params }: AppsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "apps" });
  const tFooter = await getTranslations({ locale, namespace: "footer" });
  const tMetadata = await getTranslations({ locale, namespace: "metadata" });
  const tAppPromo = await getTranslations({ locale, namespace: "appPromo" });
  const pageUrl = buildLocalePageUrl(locale, "/apps");

  const badgeLabels = {
    appStoreLabel: tFooter("appStoreAria"),
    appStoreBadgeLine1: tFooter("appStoreBadgeLine1"),
    appStoreBadgeLine2: tFooter("appStoreBadgeLine2"),
    playStoreLabel: tFooter("playStoreAria"),
    playStoreBadgeLine1: tFooter("playStoreBadgeLine1"),
    playStoreBadgeLine2: tFooter("playStoreBadgeLine2"),
  };

  const highlights = [
    t("highlights.places"),
    t("highlights.official"),
    t("highlights.warnings"),
    t("highlights.languages"),
  ];

  const hero = clipSources("header", locale);

  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "MobileApplication",
    name: tMetadata("siteTitle"),
    description: t("metaDescription"),
    url: pageUrl,
    applicationCategory: "WeatherApplication",
    operatingSystem: "iOS, iPadOS, watchOS, tvOS, Android",
    inLanguage: ["lv", "en", "ru"],
    image: `${getSiteUrl()}/brand/icon.png`,
    sameAs: [APP_STORE_URL, PLAY_STORE_URL],
    publisher: { "@id": `${getSiteUrl()}/#website` },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }}
      />
      <TopNav active="apps" />
      <main
        id={MAIN_CONTENT_ID}
        className="mx-auto w-full max-w-6xl px-4 pt-6 pb-10 sm:px-6 sm:pt-10 sm:pb-16"
      >
        <section className="grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-16">
          <div>
            <div className="flex items-center gap-3">
              <BrandMark size={56} className="h-14 w-14 shadow-sm" />
              <p className="text-sm font-semibold tracking-wide text-sky-700 uppercase dark:text-sky-300">
                {t("eyebrow")}
              </p>
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
              {t("title")}
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-8 text-pretty text-slate-600 dark:text-slate-300">
              {t("intro")}
            </p>
            <div className="mt-7 flex items-center gap-6">
              <div>
                <StoreBadges
                  {...badgeLabels}
                  size="lg"
                  source="apps_page"
                  className="gap-3"
                />
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  {t("platforms")}
                </p>
              </div>
              {/* Desktop visitors can't install here; the QR hands off to their phone. */}
              <div className="hidden shrink-0 items-center gap-3 lg:flex">
                <AppQrCode
                  source="apps_page"
                  locale={locale}
                  label={tAppPromo("qrAlt")}
                  className="h-28 w-28"
                />
                <p className="max-w-28 text-xs text-slate-500 dark:text-slate-400">
                  {tAppPromo("qrCaption")}
                </p>
              </div>
            </div>
            <ul className="mt-8 flex flex-wrap gap-2">
              {highlights.map((item) => (
                <li
                  key={item}
                  className="rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="mx-auto w-full max-w-[18rem] md:max-w-none">
            <FeatureClip
              src={hero.src}
              poster={hero.poster}
              label={t("heroClip")}
              className="aspect-[9/16] w-full rounded-[2rem] bg-slate-900 object-cover shadow-xl ring-1 ring-slate-900/10 dark:ring-white/10"
            />
          </div>
        </section>

        {SECTIONS.map((section) => (
          <section
            key={section.id}
            aria-labelledby={`apps-${section.id}`}
            className="mt-16 sm:mt-20"
          >
            <h2
              id={`apps-${section.id}`}
              className="text-2xl font-bold tracking-tight sm:text-3xl"
            >
              {t(`${section.id}Title`)}
            </h2>
            <p className="mt-2 max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-300">
              {t(`${section.id}Lead`)}
            </p>
            {/* One clip per row, alternating sides, so only one video
                competes for attention at a time. */}
            <ul className="mt-8 space-y-12 sm:mt-10 sm:space-y-16">
              {section.features.map((feature, index) => {
                const clip = clipSources(feature, locale);
                const title = t(`features.${feature}.title`);
                const flipped = index % 2 === 1;
                return (
                  <li
                    key={feature}
                    className={`mx-auto grid max-w-4xl items-center gap-6 sm:gap-10 lg:gap-16 ${
                      flipped
                        ? "sm:grid-cols-[minmax(0,1fr)_minmax(0,15rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]"
                        : "sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]"
                    }`}
                  >
                    <div
                      className={`mx-auto w-full max-w-[15rem] sm:max-w-none ${
                        flipped ? "sm:order-2" : ""
                      }`}
                    >
                      <FeatureClip
                        src={clip.src}
                        poster={clip.poster}
                        label={title}
                        className="aspect-[9/16] w-full rounded-[1.75rem] bg-slate-900 object-cover shadow-lg ring-1 ring-slate-900/10 dark:ring-white/10"
                      />
                    </div>
                    <div
                      className={`text-center sm:text-left ${
                        flipped ? "sm:order-1 sm:text-right" : ""
                      }`}
                    >
                      <h3 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
                        {title}
                      </h3>
                      <p
                        className={`mx-auto mt-2 max-w-md text-base leading-7 text-pretty text-slate-600 sm:mx-0 dark:text-slate-400 ${
                          flipped ? "sm:ml-auto" : ""
                        }`}
                      >
                        {t(`features.${feature}.body`)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <section className="mt-16 flex flex-col items-center rounded-3xl bg-slate-900 px-6 py-12 text-center text-white sm:mt-20 sm:py-14 dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
          <BrandMark size={72} className="h-18 w-18" />
          <h2 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">
            {t("ctaTitle")}
          </h2>
          <p className="mt-2 max-w-md text-base text-slate-300">{t("ctaBody")}</p>
          <StoreBadges
            {...badgeLabels}
            size="lg"
            source="apps_page"
            className="mt-7 justify-center gap-3 [&_a]:ring-1 [&_a]:ring-white/25"
          />
          <div className="mt-8 hidden flex-col items-center gap-2 lg:flex">
            <AppQrCode
              source="apps_page"
              locale={locale}
              label={tAppPromo("qrAlt")}
              className="h-32 w-32 ring-white/25"
            />
            <p className="text-sm text-slate-300">{tAppPromo("qrCaption")}</p>
          </div>
        </section>

        <footer className="mt-8 text-xs text-slate-500 dark:text-slate-400">
          {t("videoNote")}
          {" · "}
          <LegalLinks />
        </footer>
      </main>
    </>
  );
}
