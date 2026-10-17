import { NextResponse } from "next/server";
import { db } from "@/db";
import { favorites, properties } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// GET ?propertyId=n — returns { isFavorited: boolean }
// GET (no params) — returns list of user's favorites
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: true, isFavorited: false, items: [] });

  const url = new URL(req.url);
  const propertyId = Number(url.searchParams.get("propertyId") ?? 0);
  if (propertyId) {
    const [row] = await db
      .select()
      .from(favorites)
      .where(and(eq(favorites.userId, user.id), eq(favorites.propertyId, propertyId)))
      .limit(1);
    return NextResponse.json({ ok: true, isFavorited: !!row });
  }
  const items = await db.select().from(favorites).where(eq(favorites.userId, user.id));
  return NextResponse.json({ ok: true, items });
}

// POST { propertyId } — toggle
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "برای افزودن به علاقه‌مندی وارد شوید" }, { status: 401 });

  const data = (await req.json().catch(() => null)) as { propertyId?: number } | null;
  if (!data?.propertyId) return NextResponse.json({ ok: false }, { status: 400 });

  const [existing] = await db
    .select()
    .from(favorites)
    .where(and(eq(favorites.userId, user.id), eq(favorites.propertyId, data.propertyId)))
    .limit(1);

  if (existing) {
    await db.delete(favorites).where(eq(favorites.id, existing.id));
    await db.update(properties).set({ favoritesCount: sql`GREATEST(0, ${properties.favoritesCount} - 1)` }).where(eq(properties.id, data.propertyId));
    return NextResponse.json({ ok: true, isFavorited: false });
  }
  await db.insert(favorites).values({ userId: user.id, propertyId: data.propertyId });
  await db.update(properties).set({ favoritesCount: sql`${properties.favoritesCount} + 1` }).where(eq(properties.id, data.propertyId));
  return NextResponse.json({ ok: true, isFavorited: true });
}
