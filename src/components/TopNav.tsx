import { getTranslations } from "next-intl/server";
import { BrandMark } from "@/components/BrandMark";
import { FavoriteToggleButton } from "@/components/FavoriteToggleButton";
import { LocationCombobox } from "@/components/LocationCombobox";
import { NavControls } from "@/components/NavControls";
import { PhoneIcon } from "@/components/PhoneIcon";
import { Link } from "@/i18n/navigation";

interface TopNavProps {
  /** Omit on pages without a forecast location (e.g. /apps): no search, refresh, wind units or share. */
  location?: { id: string; name: string };
  active?: "home" | "map" | "apps";
}

export async function TopNav({ location, active }: TopNavProps) {
  const t = await getTranslations("nav");

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/70 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/70">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-x-3 sm:px-6">
        <Link
          href="/"
          aria-label={t("brand")}
          className="flex shrink-0 items-center gap-2 font-semibold text-slate-900 dark:text-slate-100"
        >
          <BrandIcon />
          <span className="hidden sm:inline lg:hidden xl:inline">{t("brand")}</span>
        </Link>
        <nav
          className="flex shrink-0 items-center gap-1 text-sm"
          aria-label={t("brand")}
        >
          <NavLink href="/" label={t("home")} isActive={active === "home"} />
          <NavLink href="/map" label={t("map")} isActive={active === "map"} />
          {/* Phones get the app from the ⋯ menu so the header stays one row. */}
          <NavLink
            href="/apps"
            label={t("app")}
            isActive={active === "apps"}
            className="hidden sm:inline-flex"
          />
        </nav>
        {location ? (
          <div className="min-w-28 flex-1">
            <LocationCombobox
              selectedId={location.id}
              selectedName={location.name}
            />
          </div>
        ) : null}
        {location && active === "home" ? (
          <FavoriteToggleButton locationId={location.id} locationName={location.name} />
        ) : null}
        <NavControls location={location} />
      </div>
    </header>
  );
}

function NavLink({
  href,
  label,
  isActive,
  className = "inline-flex",
}: {
  href: "/" | "/map" | "/apps";
  label: string;
  isActive: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={`${className} ${
        isActive
          ? "min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg bg-sky-100 px-2 py-1.5 sm:min-h-0 sm:min-w-0 sm:rounded-md sm:px-2.5 font-medium text-sky-800 dark:bg-sky-950/80 dark:text-sky-200"
          : "min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-slate-600 sm:min-h-0 sm:min-w-0 sm:rounded-md sm:px-2.5 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
      }`}
      aria-current={isActive ? "page" : undefined}
    >
      {href === "/" ? (
        <HomeIcon />
      ) : href === "/map" ? (
        <MapIcon />
      ) : (
        <PhoneIcon className="h-6 w-6 sm:h-4 sm:w-4" />
      )}
      <span className="hidden xl:inline">{label}</span>
    </Link>
  );
}

function HomeIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6 shrink-0 sm:h-4 sm:w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 10.5 12 4l8 6.5" />
      <path d="M6.5 9.75V20h11V9.75" />
      <path d="M10 20v-6h4v6" />
    </svg>
  );
}

function MapIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6 shrink-0 sm:h-4 sm:w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 4.5 3.75 6.5v13l5.25-2 6 2 5.25-2v-13L15 6.5l-6-2Z" />
      <path d="M9 4.5v13M15 6.5v13" />
    </svg>
  );
}

function BrandIcon() {
  return <BrandMark className="h-9 w-9 shrink-0 sm:h-7 sm:w-7" />;
}
