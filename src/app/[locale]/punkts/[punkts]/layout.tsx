import { notFound } from "next/navigation";
import { getLocationId } from "./location-id";

interface LocationLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string; punkts: string }>;
}

/**
 * Resolves the place before the page's loading boundary (`loading.tsx` sits
 * below this layout), so unknown places return a real 404 instead of a
 * streamed 200 behind the forecast skeleton.
 */
export default async function LocationLayout({ children, params }: LocationLayoutProps) {
  const { punkts } = await params;
  if (!(await getLocationId(punkts))) notFound();
  return children;
}
