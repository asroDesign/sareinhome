import { NextResponse } from "next/server";
import { db } from "@/db";
import { blogCategories } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });

  const data = (await req.json().catch(() => null)) as { name?: string; slug?: string } | null;
  if (!data?.name || !data.slug) return NextResponse.json({ ok: false, error: "نام و slug الزامی" }, { status: 400 });
  try {
    const [row] = await db.insert(blogCategories).values({ name: data.name, slug: data.slug }).returning();
    return NextResponse.json({ ok: true, category: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این slug قبلاً استفاده شده" }, { status: 409 });
  }
}
