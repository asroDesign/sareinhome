import { NextResponse } from "next/server";
import { db } from "@/db";
import { categoryFeatures, featureDefinitions } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

// POST { categoryId, featureId?, all?, action: "link" | "unlink" }
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const data = (await req.json().catch(() => null)) as {
    categoryId?: number; featureId?: number; all?: boolean; action?: "link" | "unlink";
  } | null;
  if (!data?.categoryId || !data.action) return NextResponse.json({ ok: false }, { status: 400 });

  if (data.all) {
    if (data.action === "link") {
      const feats = await db.select({ id: featureDefinitions.id }).from(featureDefinitions);
      const rows = feats.map((f) => ({ categoryId: data.categoryId!, featureId: f.id }));
      if (rows.length > 0) await db.insert(categoryFeatures).values(rows).onConflictDoNothing();
    } else {
      await db.delete(categoryFeatures).where(eq(categoryFeatures.categoryId, data.categoryId));
    }
    return NextResponse.json({ ok: true });
  }

  if (!data.featureId) return NextResponse.json({ ok: false }, { status: 400 });
  if (data.action === "link") {
    await db.insert(categoryFeatures).values({ categoryId: data.categoryId, featureId: data.featureId }).onConflictDoNothing();
  } else {
    await db.delete(categoryFeatures).where(and(eq(categoryFeatures.categoryId, data.categoryId), eq(categoryFeatures.featureId, data.featureId)));
  }
  return NextResponse.json({ ok: true });
}
