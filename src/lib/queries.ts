import { cache } from "react";
import { db } from "@/db";
import {
  agencies,
  categories,
  cities,
  neighborhoods,
  properties,
  provinces,
} from "@/db/schema";
import { and, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from "drizzle-orm";
import { normalizePropertySlug } from "@/lib/property-url";

export type PropertyListItem = Awaited<ReturnType<typeof listProperties>>["items"][number];

export type PropertyFilters = {
  q?: string;
  categorySlug?: string;
  citySlug?: string;
  deal?: string;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  rooms?: number;
  featuredOnly?: boolean;
  /** Leaves featured listings out (they have their own block on the homepage). */
  excludeFeatured?: boolean;
  /** Skips the count query when the caller does not paginate. */
  withTotal?: boolean;
  verifiedOnly?: boolean;
  sort?: string;
  limit?: number;
  offset?: number;
};

export async function listProperties(filters: PropertyFilters = {}) {
  const wheres: SQL[] = [sql`${properties.status} = 'published' and (${properties.expiresAt} is null or ${properties.expiresAt} > now())`];

  if (filters.q) {
    wheres.push(
      or(
        ilike(properties.title, `%${filters.q}%`),
        ilike(properties.description, `%${filters.q}%`)
      )!
    );
  }
  if (filters.categorySlug) {
    const cat = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, filters.categorySlug))
      .limit(1);
    if (cat[0]) wheres.push(eq(properties.categoryId, cat[0].id));
  }
  if (filters.deal) {
    const catIds = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.dealType, filters.deal));
    if (catIds.length) wheres.push(inArray(properties.categoryId, catIds.map((c) => c.id)));
  }
  if (filters.citySlug) {
    const city = await db.select({ id: cities.id }).from(cities).where(eq(cities.slug, filters.citySlug)).limit(1);
    if (city[0]) wheres.push(eq(properties.cityId, city[0].id));
  }
  if (typeof filters.minPrice === "number") wheres.push(gte(properties.price, filters.minPrice));
  if (typeof filters.maxPrice === "number") wheres.push(lte(properties.price, filters.maxPrice));
  if (typeof filters.minArea === "number") wheres.push(gte(properties.area, filters.minArea));
  if (typeof filters.maxArea === "number") wheres.push(lte(properties.area, filters.maxArea));
  if (typeof filters.rooms === "number") wheres.push(gte(properties.rooms, filters.rooms));
  if (filters.excludeFeatured) wheres.push(eq(properties.isFeatured, false));
  if (filters.featuredOnly) wheres.push(eq(properties.isFeatured, true));
  if (filters.verifiedOnly) wheres.push(eq(properties.isVerified, true));

  const orderBy = (() => {
    switch (filters.sort) {
      case "price_asc":
        return sql`${properties.price} asc nulls last`;
      case "price_desc":
        return desc(properties.price);
      case "area_desc":
        return desc(properties.area);
      case "popular":
        return desc(properties.views);
      default:
        // Newest first; listings without a publish date fall back to their creation date.
        return sql`coalesce(${properties.publishedAt}, ${properties.createdAt}) desc nulls last, ${properties.id} desc`;
    }
  })();

  const rows = await db
    .select({
      id: properties.id,
      slug: properties.slug,
      title: properties.title,
      coverImage: properties.coverImage,
      price: properties.price,
      rentPrice: properties.rentPrice,
      mortgagePrice: properties.mortgagePrice,
      dailyPrice: properties.dailyPrice,
      area: properties.area,
      rooms: properties.rooms,
      isFeatured: properties.isFeatured,
      isUrgent: properties.isUrgent,
      isVerified: properties.isVerified,
      hasTour: properties.hasTour,
      publishedAt: properties.publishedAt,
      lat: properties.lat,
      lng: properties.lng,
      views: properties.views,
      cityName: cities.name,
      citySlug: cities.slug,
      neighborhoodName: neighborhoods.name,
      categoryName: categories.name,
      categorySlug: categories.slug,
      dealType: categories.dealType,
    })
    .from(properties)
    .leftJoin(cities, eq(properties.cityId, cities.id))
    .leftJoin(neighborhoods, eq(properties.neighborhoodId, neighborhoods.id))
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(and(...wheres))
    .orderBy(desc(properties.isFeatured), orderBy)
    .limit(filters.limit ?? 24)
    .offset(filters.offset ?? 0);

  if (filters.withTotal === false) return { items: rows, total: rows.length };

  const countRes = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(and(...wheres));

  return { items: rows, total: countRes[0]?.c ?? 0 };
}

export const getPropertyBySlug = cache(async (slug: string, viewerUserId: number | null = null, viewerIsAdmin = false) => {
  const normalizedSlug = normalizePropertySlug(slug);
  const encodedSlug = encodeURIComponent(normalizedSlug);
  const rawSlug = slug.trim().normalize("NFC");
  const rawEncodedSlug = encodeURIComponent(rawSlug);
  const slugCandidates = [...new Set([normalizedSlug, encodedSlug, encodedSlug.toLowerCase(), rawSlug, rawEncodedSlug])];
  const publicVisibility = sql`${properties.status} = 'published' and (${properties.expiresAt} is null or ${properties.expiresAt} > now())`;
  const visibility = viewerIsAdmin
    ? sql`true`
    : viewerUserId
      ? or(publicVisibility, eq(properties.userId, viewerUserId))!
      : publicVisibility;
  const rows = await db
    .select({
      property: properties,
      category: categories,
      city: cities,
      province: provinces,
      neighborhood: neighborhoods,
      agency: agencies,
    })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .leftJoin(cities, eq(properties.cityId, cities.id))
    .leftJoin(provinces, eq(properties.provinceId, provinces.id))
    .leftJoin(neighborhoods, eq(properties.neighborhoodId, neighborhoods.id))
    .leftJoin(agencies, eq(properties.agencyId, agencies.id))
    .where(and(inArray(properties.slug, slugCandidates), visibility))
    .orderBy(sql`case ${properties.slug} when ${normalizedSlug} then 0 when ${encodedSlug} then 1 else 2 end`)
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  const isPublic = row.property.status === "published" && (!row.property.expiresAt || row.property.expiresAt > new Date());
  return { ...row, isPreview: !isPublic };
});

export async function getRelatedProperties(propertyId: number, categoryId: number, cityId: number | null, limit = 6) {
  // Prefer same category AND same city; if not enough, fall back to same city (any category), then any category.
  const base = {
    id: properties.id,
    slug: properties.slug,
    title: properties.title,
    coverImage: properties.coverImage,
    price: properties.price,
    rentPrice: properties.rentPrice,
    mortgagePrice: properties.mortgagePrice,
    dailyPrice: properties.dailyPrice,
    area: properties.area,
    rooms: properties.rooms,
    isFeatured: properties.isFeatured,
    isUrgent: properties.isUrgent,
    isVerified: properties.isVerified,
    hasTour: properties.hasTour,
    publishedAt: properties.publishedAt,
    cityName: cities.name,
    neighborhoodName: neighborhoods.name,
    categoryName: categories.name,
    dealType: categories.dealType,
  };

  async function run(where: SQL) {
    return db
      .select(base)
      .from(properties)
      .leftJoin(cities, eq(properties.cityId, cities.id))
      .leftJoin(neighborhoods, eq(properties.neighborhoodId, neighborhoods.id))
      .innerJoin(categories, eq(properties.categoryId, categories.id))
      .where(where)
      .orderBy(desc(properties.publishedAt))
      .limit(limit);
  }

  const commonExcl = and(sql`${properties.status} = 'published' and (${properties.expiresAt} is null or ${properties.expiresAt} > now())`, sql`${properties.id} <> ${propertyId}`)!;

  // 1. Same city + same category
  let rows: Awaited<ReturnType<typeof run>> = [];
  if (cityId) {
    rows = await run(and(commonExcl, eq(properties.categoryId, categoryId), eq(properties.cityId, cityId))!);
  }
  // 2. Same city, any category
  if (rows.length < limit && cityId) {
    const rest = limit - rows.length;
    const more = await db
      .select(base)
      .from(properties)
      .leftJoin(cities, eq(properties.cityId, cities.id))
      .leftJoin(neighborhoods, eq(properties.neighborhoodId, neighborhoods.id))
      .innerJoin(categories, eq(properties.categoryId, categories.id))
      .where(and(commonExcl, eq(properties.cityId, cityId), sql`${properties.id} not in (${rows.length ? sql.join(rows.map((r) => sql`${r.id}`), sql`, `) : sql`0`})`)!)
      .orderBy(desc(properties.publishedAt))
      .limit(rest);
    rows = [...rows, ...more];
  }
  // 3. Same category, any city
  if (rows.length < limit) {
    const rest = limit - rows.length;
    const more = await db
      .select(base)
      .from(properties)
      .leftJoin(cities, eq(properties.cityId, cities.id))
      .leftJoin(neighborhoods, eq(properties.neighborhoodId, neighborhoods.id))
      .innerJoin(categories, eq(properties.categoryId, categories.id))
      .where(and(commonExcl, eq(properties.categoryId, categoryId), sql`${properties.id} not in (${rows.length ? sql.join(rows.map((r) => sql`${r.id}`), sql`, `) : sql`0`})`)!)
      .orderBy(desc(properties.publishedAt))
      .limit(rest);
    rows = [...rows, ...more];
  }
  return rows;
}

export async function listCategories() {
  return db.select().from(categories).orderBy(categories.id);
}

export async function listCities() {
  return db
    .select({ id: cities.id, name: cities.name, slug: cities.slug, provinceName: provinces.name })
    .from(cities)
    .innerJoin(provinces, eq(cities.provinceId, provinces.id))
    .orderBy(cities.name);
}

export async function getStats() {
  const rows = await db.execute<{
    properties: number;
    verified: number;
    featured: number;
    agencies: number;
  }>(sql`
    select
      (select count(*)::int from properties where status = 'published' and (expires_at is null or expires_at > now())) as properties,
      (select count(*)::int from properties where is_verified = true) as verified,
      (select count(*)::int from properties where is_featured = true) as featured,
      (select count(*)::int from agencies) as agencies
  `);
  return (
    rows.rows[0] ?? { properties: 0, verified: 0, featured: 0, agencies: 0 }
  );
}
