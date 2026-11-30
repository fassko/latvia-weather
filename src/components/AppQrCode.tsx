import QRCode from "qrcode";
import { getSiteUrl } from "@/lib/site";
import { buildGetAppPath, type AppPromoSource } from "@/lib/mobile-app";

interface AppQrCodeProps {
  source: AppPromoSource;
  locale: string;
  label: string;
  className?: string;
}

/**
 * QR code to `/get-app`, which sends the scanning phone to its own store.
 * Rendered on the server as inline SVG so it needs no image request.
 */
export async function AppQrCode({ source, locale, label, className = "" }: AppQrCodeProps) {
  const url = `${getSiteUrl()}${buildGetAppPath(source, locale)}`;
  const svg = await QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 0,
    color: { dark: "#0f172a", light: "#ffffff" },
  });

  return (
    <div
      role="img"
      aria-label={label}
      className={`rounded-xl bg-white p-2 ring-1 ring-slate-200 dark:ring-slate-700 [&>svg]:block [&>svg]:h-full [&>svg]:w-full ${className}`}
      // Generated locally by `qrcode` from our own URL, never from user input.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
