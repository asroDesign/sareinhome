/**
 * Data for the city landing pages (/city/[citySlug] and /city/[citySlug]/[categorySlug]).
 * Each page targets a search such as "فروش آپارتمان سرعین" and lists only live listings.
 */
import { cache } from "react";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, cities, properties, provinces } from "@/db/schema";

const LIVE = sql`${properties.status} = 'published' and (${properties.expiresAt} is null or ${properties.expiresAt} > now())`;

export const getCityBySlug = cache(async (citySlug: string) => {
  const [row] = await db
    .select({ id: cities.id, name: cities.name, slug: cities.slug, provinceName: provinces.name })
    .from(cities)
    .innerJoin(provinces, eq(cities.provinceId, provinces.id))
    .where(eq(cities.slug, citySlug))
    .limit(1);
  return row ?? null;
});

export const getCategoryBySlug = cache(async (categorySlug: string) => {
  const [row] = await db.select().from(categories).where(eq(categories.slug, categorySlug)).limit(1);
  return row ?? null;
});

/** Live listing counts per category in one city; used for the internal links and the city page. */
export const getCityCategoryCounts = cache(async (cityId: number) => {
  return db
    .select({
      slug: categories.slug,
      name: categories.name,
      dealType: categories.dealType,
      count: sql<number>`count(*)::int`,
    })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(and(eq(properties.cityId, cityId), LIVE))
    .groupBy(categories.id, categories.slug, categories.name, categories.dealType)
    .orderBy(categories.id);
});

/** Summary figures that make a city page more than a list: count, price range and price per meter. */
export const getCitySummary = cache(async (cityId: number, categoryId?: number) => {
  const filter = categoryId ? and(eq(properties.cityId, cityId), eq(properties.categoryId, categoryId), LIVE) : and(eq(properties.cityId, cityId), LIVE);
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      minPrice: sql<number | null>`min(coalesce(${properties.price}, ${properties.rentPrice}, ${properties.mortgagePrice}, ${properties.dailyPrice}))::bigint`,
      avgPerMeter: sql<number | null>`avg(${properties.pricePerMeter})::bigint`,
    })
    .from(properties)
    .where(filter);
  return {
    total: row?.total ?? 0,
    minPrice: row?.minPrice == null ? null : Number(row.minPrice),
    avgPerMeter: row?.avgPerMeter == null ? null : Number(row.avgPerMeter),
  };
});

/** Every city/category pair with a live listing; feeds the sitemap so only useful pages are offered. */
export const getCityCategoryPairs = cache(async () => {
  return db
    .selectDistinct({ citySlug: cities.slug, categorySlug: categories.slug })
    .from(properties)
    .innerJoin(cities, eq(properties.cityId, cities.id))
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(LIVE);
});
