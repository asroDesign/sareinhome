import { NextResponse } from "next/server";
import { db } from "@/db";
import { provinces } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const data = await req.json();
  if (!data?.name || !data.slug) return NextResponse.json({ ok: false, error: "فیلدها ناقص" }, { status: 400 });
  try {
    const [row] = await db.insert(provinces).values({ name: data.name, slug: data.slug }).returning();
    return NextResponse.json({ ok: true, province: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این slug قبلاً استفاده شده" }, { status: 409 });
  }
}
