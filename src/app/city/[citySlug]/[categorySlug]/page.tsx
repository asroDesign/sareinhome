import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listProperties } from "@/lib/queries";
import { DEAL_LABELS, SITE_URL } from "@/lib/constants";
import { formatNumber, formatPrice, toFa } from "@/lib/format";
import { getCategoryBySlug, getCityBySlug, getCityCategoryCounts, getCitySummary } from "@/lib/city-seo";
import { CityPageShell } from "../../CityPageShell";
import { cityMapPins } from "@/lib/city-map";

export const dynamic = "force-dynamic";

const PER_PAGE = 12;

type Params = Promise<{ citySlug: string; categorySlug: string }>;
type Search = Promise<{ page?: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { citySlug, categorySlug } = await params;
  const [city, category] = await Promise.all([getCityBySlug(citySlug), getCategoryBySlug(categorySlug)]);
  if (!city || !category) return { title: "صفحه پیدا نشد", robots: { index: false, follow: false } };
  const summary = await getCitySummary(city.id, category.id);
  const deal = DEAL_LABELS[category.dealType] ?? "";
  const title = `${category.name} در ${city.name}`;
  const price = summary.minPrice ? ` از ${formatPrice(summary.minPrice)}` : "";
  return {
    title,
    description: `${toFa(formatNumber(summary.total))} آگهی ${category.name} در ${city.name} (${deal})${price}، با قیمت، متراژ، عکس و مشخصات کامل در املاک‌یاب.`,
    alternates: { canonical: `${SITE_URL}/city/${city.slug}/${category.slug}` },
    robots: summary.total > 0 ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title, url: `${SITE_URL}/city/${city.slug}/${category.slug}` },
  };
}

export default async function CityCategoryPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { citySlug, categorySlug } = await params;
  const sp = await searchParams;
  const [city, category] = await Promise.all([getCityBySlug(citySlug), getCategoryBySlug(categorySlug)]);
  if (!city || !category) notFound();
  const page = Math.max(1, Number(sp.page ?? 1) || 1);

  const [result, counts, summary, mapPoints] = await Promise.all([
    listProperties({ citySlug: city.slug, categorySlug: category.slug, sort: "recent", limit: PER_PAGE, offset: (page - 1) * PER_PAGE }),
    getCityCategoryCounts(city.id),
    getCitySummary(city.id, category.id),
    cityMapPins({ citySlug: city.slug, categorySlug: category.slug }),
  ]);

  return (
    <CityPageShell
      city={city}
      category={category}
      summary={summary}
      counts={counts}
      items={result.items}
      mapPoints={mapPoints}
      page={page}
      perPage={PER_PAGE}
      basePath={`/city/${city.slug}/${category.slug}`}
    />
  );
}
