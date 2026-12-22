import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { blogPosts, faqs } from "@/db/schema";
import { getStats, listCategories, listProperties } from "@/lib/queries";

export type HomeData = {
  featured: Awaited<ReturnType<typeof listProperties>>;
  latest: Awaited<ReturnType<typeof listProperties>>;
  cats: Awaited<ReturnType<typeof listCategories>>;
  stats: Awaited<ReturnType<typeof getStats>>;
  faqRows: (typeof faqs.$inferSelect)[];
  blogRows: (typeof blogPosts.$inferSelect)[];
};

/** Shared data source for the public homepage and the builder preview. */
export async function getHomeData(): Promise<HomeData> {
  const [featured, latest, cats, stats, faqRows, blogRows] = await Promise.all([
    listProperties({ featuredOnly: true, limit: 16 }),
    listProperties({ limit: 16, sort: "recent" }),
    listCategories(),
    getStats(),
    db.select().from(faqs).orderBy(faqs.sortOrder),
    db.select().from(blogPosts).where(eq(blogPosts.isPublished, true)).orderBy(desc(blogPosts.publishedAt)).limit(8),
  ]);
  return { featured, latest, cats, stats, faqRows, blogRows };
}
