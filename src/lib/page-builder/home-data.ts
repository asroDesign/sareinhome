/**
 * Data behind the page-builder homepage. The published document and its data
 * are cached briefly, and only what the page's widgets show is queried.
 */
import { unstable_cache } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { blogPosts, categories, faqs, pageBuilderDocs } from "@/db/schema";
import { getStats, listProperties } from "@/lib/queries";
import { sanitizePageDocument } from "./sanitize";
import { parseDocument, type PageDocument } from "./types";

export const HOME_DOC_TAG = "home-doc";
export const HOME_DATA_TAG = "home-data";
/** Seconds a new listing or post may take to appear on the homepage. */
const FRESH_FOR = 60;

/** How much of each source a document needs; 0 / false skips the query. */
export type HomeNeeds = { featured: number; latest: number; blog: number; categories: boolean; stats: boolean; faqs: boolean };
export const ALL_HOME_NEEDS: HomeNeeds = { featured: 16, latest: 16, blog: 8, categories: true, stats: true, faqs: true };

const NO_STATS: Awaited<ReturnType<typeof getStats>> = { properties: 0, verified: 0, featured: 0, agencies: 0 };
const getProperties = (filters: { featuredOnly?: boolean; excludeFeatured?: boolean; limit: number }) =>
  filters.limit > 0 ? listProperties({ ...filters, sort: "recent", withTotal: false }).then((r) => r.items) : Promise.resolve([]);

export async function getHomeData(needs: HomeNeeds) {
  const [featured, latest, cats, stats, faqRows, blogRows] = await Promise.all([
    getProperties({ featuredOnly: true, limit: needs.featured }),
    getProperties({ excludeFeatured: true, limit: needs.latest }),
    needs.categories ? db.select({ id: categories.id, name: categories.name, slug: categories.slug, coverImage: categories.coverImage }).from(categories).orderBy(categories.id) : [],
    needs.stats ? getStats() : NO_STATS,
    needs.faqs ? db.select({ id: faqs.id, question: faqs.question, answer: faqs.answer }).from(faqs).orderBy(faqs.sortOrder) : [],
    needs.blog
      ? db.select({ id: blogPosts.id, slug: blogPosts.slug, title: blogPosts.title, excerpt: blogPosts.excerpt, coverImage: blogPosts.coverImage })
          .from(blogPosts).where(eq(blogPosts.isPublished, true)).orderBy(desc(blogPosts.publishedAt)).limit(needs.blog)
      : [],
  ]);
  return { featured: { items: featured }, latest: { items: latest }, cats, stats, faqRows, blogRows };
}

export type HomeData = Awaited<ReturnType<typeof getHomeData>>;

/** Note: dates come back as ISO strings on a cache hit. */
export const getCachedHomeData = unstable_cache(getHomeData, ["home-data"], { tags: [HOME_DATA_TAG], revalidate: FRESH_FOR });

/** The live document, sanitized; null until the page builder has published one. */
export const getPublishedHomeDoc = unstable_cache(
  async (): Promise<PageDocument | null> => {
    const [row] = await db.select({ doc: pageBuilderDocs.publishedDoc }).from(pageBuilderDocs).where(eq(pageBuilderDocs.slug, "home")).limit(1);
    if (!row?.doc || Object.keys(row.doc as object).length === 0) return null;
    return sanitizePageDocument(parseDocument(row.doc));
  },
  ["home-doc"],
  { tags: [HOME_DOC_TAG], revalidate: FRESH_FOR },
);

export function homeNeeds(doc: PageDocument): HomeNeeds {
  const needs: HomeNeeds = { featured: 0, latest: 0, blog: 0, categories: false, stats: false, faqs: false };
  const limit = (value: unknown, fallback: number, max: number) => Math.min(max, Math.max(1, Number(value) || fallback));
  for (const { type, props } of doc.sections.filter((s) => !s.hidden).flatMap((s) => s.columns.flat()).filter((w) => !w.hidden)) {
    if (type === "hero") {
      needs.featured = Math.max(needs.featured, 1);
      needs.latest = Math.max(needs.latest, 1);
      needs.stats ||= Boolean(props.showStats);
      needs.categories ||= Boolean(props.showSearch);
    } else if (type === "searchBox") needs.categories = true;
    else if (type === "categoryGrid") {
      // Listings lend their cover to categories that have none.
      needs.categories = true;
      needs.featured = Math.max(needs.featured, 8);
      needs.latest = Math.max(needs.latest, 8);
    } else if (type === "featuredList") needs.featured = Math.max(needs.featured, limit(props.limit, 4, 16));
    else if (type === "latestList") needs.latest = Math.max(needs.latest, limit(props.limit, 8, 16));
    else if (type === "blogList") needs.blog = Math.max(needs.blog, limit(props.limit, 3, 8));
    else if (type === "statsRow") needs.stats = true;
    else if (type === "faqList") needs.faqs = true;
  }
  return needs;
}
