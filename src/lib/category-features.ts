import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categoryFeatures, featureDefinitions } from "@/db/schema";

/** Keeps only feature keys that are linked to the category, so amenities never leak across categories. */
export async function keepCategoryFeatures(categoryId: number, keys: string[]): Promise<string[]> {
  if (keys.length === 0) return [];
  const rows = await db
    .select({ key: featureDefinitions.key })
    .from(categoryFeatures)
    .innerJoin(featureDefinitions, eq(categoryFeatures.featureId, featureDefinitions.id))
    .where(eq(categoryFeatures.categoryId, categoryId));
  const allowed = new Set(rows.map((r) => r.key));
  return [...new Set(keys)].filter((k) => allowed.has(k));
}
