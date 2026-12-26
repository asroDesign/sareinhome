import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listProperties } from "@/lib/queries";
import { SITE_URL } from "@/lib/constants";
import { formatNumber, toFa } from "@/lib/format";
import { getCityBySlug, getCityCategoryCounts, getCitySummary } from "@/lib/city-seo";
import { cityMapPins } from "@/lib/city-map";
import { CityPageShell } from "../CityPageShell";

export const dynamic = "force-dynamic";

const PER_PAGE = 12;

type Params = Promise<{ citySlug: string }>;
type Search = Promise<{ page?: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { citySlug } = await params;
  const city = await getCityBySlug(citySlug);
  if (!city) return { title: "صفحه پیدا نشد", robots: { index: false, follow: false } };
  const summary = await getCitySummary(city.id);
  const title = `خرید، فروش و اجاره ملک در ${city.name}`;
  return {
    title,
    description: `${toFa(formatNumber(summary.total))} آگهی ملک در ${city.name} (${city.provinceName}): آپارتمان، ویلا، زمین، مغازه و اجاره روزانه با قیمت و مشخصات کامل.`,
    alternates: { canonical: `${SITE_URL}/city/${city.slug}` },
    // A city page without listings is not useful to search engines yet.
    robots: summary.total > 0 ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title, url: `${SITE_URL}/city/${city.slug}` },
  };
}

export default async function CityPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { citySlug } = await params;
  const sp = await searchParams;
  const city = await getCityBySlug(citySlug);
  if (!city) notFound();
  const page = Math.max(1, Number(sp.page ?? 1) || 1);

  const [result, counts, summary, mapPoints] = await Promise.all([
    listProperties({ citySlug: city.slug, sort: "recent", limit: PER_PAGE, offset: (page - 1) * PER_PAGE }),
    getCityCategoryCounts(city.id),
    getCitySummary(city.id),
    cityMapPins({ citySlug: city.slug }),
  ]);

  return (
    <CityPageShell
      city={city}
      summary={summary}
      counts={counts}
      items={result.items}
      mapPoints={mapPoints}
      page={page}
      perPage={PER_PAGE}
      basePath={`/city/${city.slug}`}
    />
  );
}
