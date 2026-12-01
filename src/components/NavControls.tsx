"use client";

import { Suspense, useEffect, useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { PhoneIcon } from "@/components/PhoneIcon";
import { RefreshButton } from "@/components/RefreshButton";
import { ShareButton } from "@/components/ShareButton";
import { ThemeSegmentedToggle } from "@/components/ThemeSegmentedToggle";
import { WindUnitsToggle } from "@/components/WindUnitsToggle";
import { buildGetAppPath } from "@/lib/mobile-app";

/** Wide screens: inline controls. Below lg: overflow menu so the location picker keeps room and the header stays one row. */
interface NavControlsProps {
  /** Without a location only the language and theme controls are shown. */
  location?: { id: string; name: string };
}

export function NavControls({ location }: NavControlsProps) {
  return (
    <>
      <div className="ml-auto hidden shrink-0 items-center justify-end gap-2 lg:flex">
        {location ? (
          <>
            <RefreshButton />
            <WindUnitsToggle />
          </>
        ) : null}
        <Suspense fallback={null}>
          <LanguageSwitcher />
        </Suspense>
        <ThemeSegmentedToggle />
        {location ? (
          <Suspense fallback={null}>
            <ShareButton locationId={location.id} locationName={location.name} />
          </Suspense>
        ) : null}
      </div>
      <div className="ml-auto shrink-0 lg:hidden">
        <NavOverflowMenu location={location} />
      </div>
    </>
  );
}

function NavOverflowMenu({ location }: NavControlsProps) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? t("closeControls") : t("moreControls")}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <CloseIcon /> : <MoreIcon />}
      </button>
      {open ? (
        <div
          id={panelId}
          role="group"
          aria-label={t("moreControls")}
          className="absolute right-0 z-50 mt-2 flex w-[min(100vw-2rem,18rem)] flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          {location ? (
            <div className="flex flex-wrap items-center gap-2">
              <RefreshButton />
              <WindUnitsToggle />
              <Suspense fallback={null}>
                <ShareButton locationId={location.id} locationName={location.name} />
              </Suspense>
            </div>
          ) : null}
          <Suspense fallback={null}>
            <LanguageSwitcher fullWidth />
          </Suspense>
          <ThemeSegmentedToggle fullWidth />
          <a
            href={buildGetAppPath("nav", locale)}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-sky-700 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-800"
          >
            <PhoneIcon />
            {t("getApp")}
          </a>
        </div>
      ) : null}
    </div>
  );
}

function MoreIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="5" cy="12" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="19" cy="12" r="1.75" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
