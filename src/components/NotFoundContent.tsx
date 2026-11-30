import { getLocale, getTranslations } from "next-intl/server";
import { AppPromoCard } from "@/components/AppPromoCard";
import { Link } from "@/i18n/navigation";
import { LegalLinks } from "@/components/LegalLinks";
import { MAIN_CONTENT_ID } from "@/components/SkipToContent";

/** Localized 404 body, rendered inside the `[locale]` layout. */
export async function NotFoundContent() {
  const locale = await getLocale();
  const t = await getTranslations("notFound");
  const tMetadata = await getTranslations("metadata");

  return (
    <main
      id={MAIN_CONTENT_ID}
      className="mx-auto flex min-h-[80vh] w-full max-w-3xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6"
    >
      <title>{`${t("title")} — ${tMetadata("siteTitle")}`}</title>
      <p
        aria-hidden="true"
        className="select-none text-7xl font-extrabold tracking-tight text-sky-600/90 sm:text-8xl dark:text-sky-400/90"
      >
        4
        <span className="inline-block animate-[spin_6s_linear_infinite] motion-reduce:animate-none">
          🌀
        </span>
        4
      </p>
      <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {t("code")}
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-100">
        {t("title")}
      </h1>
      <p className="mt-4 max-w-md text-base leading-7 text-slate-600 dark:text-slate-400">
        {t("description")}
      </p>
      <div className="mt-8 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          {t("home")}
        </Link>
        <Link
          href="/map"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-sky-300 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-sky-600 dark:hover:bg-slate-800"
        >
          {t("map")}
        </Link>
      </div>
      <div className="mt-12 w-full text-left">
        <AppPromoCard locale={locale} variant="notFound" />
      </div>
      <p className="mt-10 text-sm text-slate-500 dark:text-slate-400">
        <LegalLinks />
      </p>
    </main>
  );
}
