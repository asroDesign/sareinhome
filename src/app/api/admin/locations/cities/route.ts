import { NextResponse } from "next/server";
import { db } from "@/db";
import { cities } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const data = await req.json();
  if (!data?.name || !data.slug || !data.provinceId) return NextResponse.json({ ok: false, error: "فیلدها ناقص" }, { status: 400 });
  try {
    const [row] = await db.insert(cities).values({ name: data.name, slug: data.slug, provinceId: data.provinceId }).returning();
    return NextResponse.json({ ok: true, city: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این slug قبلاً استفاده شده" }, { status: 409 });
  }
}
