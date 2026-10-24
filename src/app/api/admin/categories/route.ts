import { NextResponse } from "next/server";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const data = (await req.json().catch(() => null)) as { name?: string; slug?: string; dealType?: string; icon?: string; coverImage?: string } | null;
  const deals = ["sale", "rent", "mortgage", "daily", "preSale"];
  const validImage = (value?: string) => !value || (value.length <= 2000 && !value.startsWith("//") && (/^\/api\/media\/[0-9a-f-]{36}$/i.test(value) || (() => { try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; } })()));
  if (!data?.name?.trim() || data.name.length > 120 || !data.slug?.trim() || !/^[a-z0-9_-]{2,80}$/i.test(data.slug) || !deals.includes(data.dealType ?? "") || (data.icon?.length ?? 0) > 12 || !validImage(data.coverImage)) return NextResponse.json({ ok: false, error: "نام، نامک، نوع معامله یا تصویر معتبر نیست." }, { status: 400 });
  const dealType = data.dealType!;
  try {
    const [row] = await db.insert(categories).values({ name: data.name.trim(), slug: data.slug.trim(), dealType, icon: data.icon, coverImage: data.coverImage || null }).returning();
    return NextResponse.json({ ok: true, category: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این slug قبلاً استفاده شده" }, { status: 409 });
  }
}
