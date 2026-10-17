import { NextResponse } from "next/server";
import { db } from "@/db";
import { categoryFeatures, featureDefinitions } from "@/db/schema";
import { asc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rows = await db
    .select({
      id: featureDefinitions.id, key: featureDefinitions.key, label: featureDefinitions.label,
      groupName: featureDefinitions.groupName, icon: featureDefinitions.icon,
    })
    .from(categoryFeatures)
    .innerJoin(featureDefinitions, eq(categoryFeatures.featureId, featureDefinitions.id))
    .where(eq(categoryFeatures.categoryId, Number(id)))
    .orderBy(asc(featureDefinitions.sortOrder), asc(featureDefinitions.id));

  const groups: Record<string, typeof rows> = {};
  for (const r of rows) {
    if (!groups[r.groupName]) groups[r.groupName] = [];
    groups[r.groupName].push(r);
  }
  return NextResponse.json({ ok: true, features: rows, groups });
}
