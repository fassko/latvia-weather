import Link from "next/link";
import { StoreBadges } from "@/components/StoreBadges";
import { ThemeScript } from "@/components/ThemeScript";

/**
 * Root 404 for URLs outside a supported locale (e.g. `/xx/...`). The root
 * layout renders no `<html>` (that lives in `[locale]/layout`), so this page
 * provides its own document shell. Localized 404s use `[locale]/not-found`.
 */
export default function RootNotFound() {
  return (
    <html lang="lv" suppressHydrationWarning>
      <head>
        <ThemeScript />
        <title>Lapa nav atrasta — Page not found</title>
      </head>
      <body className="min-h-full bg-slate-100 font-sans text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
        <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
          <p
            aria-hidden="true"
            className="select-none text-7xl font-extrabold tracking-tight text-sky-600/90 sm:text-8xl dark:text-sky-400/90"
          >
            404
          </p>
          <h1 className="mt-6 text-3xl font-bold tracking-tight">Lapa nav atrasta</h1>
          <p className="mt-2 text-lg text-slate-600 dark:text-slate-400" lang="en">
            Page not found
          </p>
          <nav aria-label="Language" className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/lv"
              className="inline-flex min-h-11 items-center rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              Uz sākumlapu
            </Link>
            <Link
              href="/en"
              lang="en"
              className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
            >
              English
            </Link>
            <Link
              href="/ru"
              lang="ru"
              className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
            >
              Русский
            </Link>
          </nav>
          <section aria-labelledby="root-404-app" className="mt-12 flex flex-col items-center">
            <h2 id="root-404-app" className="text-base font-semibold">
              Latvia Weather lietotne · <span lang="en">mobile app</span>
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              iPhone · Android
            </p>
            <StoreBadges
              className="mt-4 justify-center"
              source="not_found"
              appStoreLabel="Download Latvia Weather on the App Store"
              appStoreBadgeLine1="Download on the"
              appStoreBadgeLine2="App Store"
              playStoreLabel="Get Latvia Weather on Google Play"
              playStoreBadgeLine1="Get it on"
              playStoreBadgeLine2="Google Play"
            />
          </section>
        </main>
      </body>
    </html>
  );
}
