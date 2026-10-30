import type { MetadataRoute } from "next";
import { db } from "@/db";
import { agencies, blogPosts, blogCategories, categories, properties } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { getSiteUrl } from "@/lib/site-url";
import { propertyHref } from "@/lib/property-url";

// Property and blog URLs come from PostgreSQL, which may not be available
// during a production build. Generate the sitemap when it is requested instead.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const SITE_URL = await getSiteUrl();
  const [propRows, agencyRows, catRows, postRows, blogCatRows] = await Promise.all([
    db.select({ slug: properties.slug, updated: properties.publishedAt }).from(properties).where(and(eq(properties.status, "published"), sql`(${properties.expiresAt} is null or ${properties.expiresAt} > now())`)),
    db.select({ slug: agencies.slug }).from(agencies),
    db.select({ slug: categories.slug }).from(categories),
    db.select({ slug: blogPosts.slug, updated: blogPosts.updatedAt }).from(blogPosts).where(and(eq(blogPosts.isPublished, true), eq(blogPosts.noIndex, false))),
    db.select({ slug: blogCategories.slug }).from(blogCategories),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, priority: 1, changeFrequency: "daily" },
    { url: `${SITE_URL}/properties`, priority: 0.9, changeFrequency: "daily" },
    { url: `${SITE_URL}/map`, priority: 0.9, changeFrequency: "daily" },
    { url: `${SITE_URL}/daily`, priority: 0.9, changeFrequency: "daily" },
    { url: `${SITE_URL}/inquiry`, priority: 0.7, changeFrequency: "weekly" },
    { url: `${SITE_URL}/agencies`, priority: 0.8, changeFrequency: "weekly" },
    { url: `${SITE_URL}/packages`, priority: 0.6, changeFrequency: "monthly" },
    { url: `${SITE_URL}/support`, priority: 0.4, changeFrequency: "monthly" },
    { url: `${SITE_URL}/tools/price-estimator`, priority: 0.6, changeFrequency: "monthly" },
    { url: `${SITE_URL}/tools/commission`, priority: 0.5, changeFrequency: "monthly" },
    { url: `${SITE_URL}/tools/mortgage`, priority: 0.5, changeFrequency: "monthly" },
    { url: `${SITE_URL}/faq`, priority: 0.4, changeFrequency: "monthly" },
    { url: `${SITE_URL}/blog`, priority: 0.9, changeFrequency: "daily" },
  ];

  return [
    ...staticPages,
    ...catRows.map((c) => ({
      url: `${SITE_URL}/properties?categorySlug=${c.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...propRows.map((p) => ({
      url: `${SITE_URL}${propertyHref(p.slug)}`,
      lastModified: p.updated ?? undefined,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...agencyRows.map((a) => ({
      url: `${SITE_URL}/agencies/${a.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...blogCatRows.map((c) => ({
      url: `${SITE_URL}/blog?cat=${c.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...postRows.map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      lastModified: p.updated ?? undefined,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
