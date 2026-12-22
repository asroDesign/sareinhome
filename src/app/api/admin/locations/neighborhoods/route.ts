import { NextResponse } from "next/server";
import { db } from "@/db";
import { neighborhoods } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const data = await req.json();
  if (!data?.name || !data.slug || !data.cityId) return NextResponse.json({ ok: false, error: "فیلدها ناقص" }, { status: 400 });
  const [row] = await db.insert(neighborhoods).values({
    name: data.name, slug: data.slug, cityId: data.cityId, avgPrice: data.avgPrice || null,
  }).returning();
  return NextResponse.json({ ok: true, neighborhood: row });
}
