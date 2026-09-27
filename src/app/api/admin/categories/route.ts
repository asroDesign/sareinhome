import { NextResponse } from "next/server";
import { db } from "@/db";
import { categories } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const data = (await req.json().catch(() => null)) as { name?: string; slug?: string; dealType?: string; icon?: string } | null;
  if (!data?.name || !data.slug || !data.dealType) return NextResponse.json({ ok: false, error: "فیلدهای الزامی خالی است" }, { status: 400 });
  try {
    const [row] = await db.insert(categories).values({ name: data.name, slug: data.slug, dealType: data.dealType, icon: data.icon }).returning();
    return NextResponse.json({ ok: true, category: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این slug قبلاً استفاده شده" }, { status: 409 });
  }
}
