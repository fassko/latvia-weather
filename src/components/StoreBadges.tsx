import { APP_STORE_URL, PLAY_STORE_URL } from "@/lib/mobile-app";

const sizeClassNames = {
  md: {
    badge: "h-10 gap-2.5 rounded-[9px] px-3.5 sm:h-11 sm:gap-3 sm:px-4",
    logo: "h-5 w-5 sm:h-6 sm:w-6",
    line1: "text-[9px] sm:text-[10px]",
    line2: "text-[17px] sm:text-[18px]",
  },
  lg: {
    badge: "h-13 gap-3 rounded-xl px-4.5 sm:h-14 sm:px-5",
    logo: "h-7 w-7",
    line1: "text-[11px]",
    line2: "text-[21px] sm:text-[22px]",
  },
} as const;

interface StoreBadgesProps {
  appStoreLabel: string;
  appStoreBadgeLine1: string;
  appStoreBadgeLine2: string;
  playStoreLabel: string;
  playStoreBadgeLine1: string;
  playStoreBadgeLine2: string;
  size?: keyof typeof sizeClassNames;
  /** Google Play install referrer, e.g. `utm_source=website&utm_medium=apps_page`. */
  playReferrer?: string;
  className?: string;
}

export function StoreBadges({
  appStoreLabel,
  appStoreBadgeLine1,
  appStoreBadgeLine2,
  playStoreLabel,
  playStoreBadgeLine1,
  playStoreBadgeLine2,
  size = "md",
  playReferrer,
  className = "",
}: StoreBadgesProps) {
  const sizes = sizeClassNames[size];
  const badgeClassName = `inline-flex w-fit items-center bg-black text-white transition hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950 ${sizes.badge}`;
  const playStoreUrl = playReferrer
    ? `${PLAY_STORE_URL}&referrer=${encodeURIComponent(playReferrer)}`
    : PLAY_STORE_URL;

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <a
        href={APP_STORE_URL}
        className={badgeClassName}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={appStoreLabel}
      >
        <AppleLogo className={sizes.logo} />
        <span className="flex min-w-0 flex-col items-start leading-none">
          <span className={`font-normal tracking-wide ${sizes.line1}`}>
            {appStoreBadgeLine1}
          </span>
          <span className={`mt-0.5 font-medium tracking-tight ${sizes.line2}`}>
            {appStoreBadgeLine2}
          </span>
        </span>
      </a>
      <a
        href={playStoreUrl}
        className={badgeClassName}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={playStoreLabel}
      >
        <PlayStoreLogo className={sizes.logo} />
        <span className="flex min-w-0 flex-col items-start leading-none">
          <span className={`font-normal tracking-wide ${sizes.line1}`}>
            {playStoreBadgeLine1}
          </span>
          <span className={`mt-0.5 font-medium tracking-tight ${sizes.line2}`}>
            {playStoreBadgeLine2}
          </span>
        </span>
      </a>
    </div>
  );
}

function AppleLogo({ className }: { className: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="M12.15 6.9c-.95 0-2.42-1.08-3.96-1.04-2.04.03-3.91 1.18-4.96 3.01-2.12 3.68-.55 9.1 1.52 12.09 1.01 1.45 2.21 3.09 3.79 3.04 1.52-.07 2.09-.99 3.94-.99 1.83 0 2.35.99 3.96.95 1.64-.03 2.68-1.48 3.68-2.95 1.17-1.7 1.65-3.35 1.68-3.44-.04-.01-3.18-1.22-3.22-4.86-.03-3.04 2.48-4.49 2.6-4.56-1.43-2.09-3.62-2.32-4.39-2.38-2-.16-3.68 1.09-4.63 1.09Zm3.39-3.09c.83-1 1.39-2.39 1.25-3.78-1.2.05-2.65.83-3.51 1.83-.77.88-1.44 2.3-1.27 3.64 1.34.1 2.7-.69 3.53-1.69Z" />
    </svg>
  );
}

function PlayStoreLogo({ className }: { className: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="M3.079 1.547A1.5 1.5 0 0 0 1.5 2.91v18.18a1.5 1.5 0 0 0 2.25 1.299l15.75-9.09a1.5 1.5 0 0 0 0-2.598L3.75 1.61a1.5 1.5 0 0 0-.671-.063Z" />
    </svg>
  );
}
