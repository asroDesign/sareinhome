import { NextResponse } from "next/server";
import { db } from "@/db";
import { blogCategories } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });

  const data = (await req.json().catch(() => null)) as { name?: string; slug?: string; coverImage?: string | null } | null;
  const name = typeof data?.name === "string" ? data.name.trim() : "";
  const slug = typeof data?.slug === "string" ? data.slug.trim() : "";
  const coverImage = data?.coverImage ?? null;
  const validImage = coverImage === null || (typeof coverImage === "string" && coverImage.length <= 2000 && !coverImage.startsWith("//") && (
    /^\/api\/media\/[0-9a-f-]{36}$/i.test(coverImage) || (() => { try { const url = new URL(coverImage); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; } })()
  ));
  if (name.length < 2 || name.length > 100 || !/^[\p{L}\p{N}-]+$/u.test(slug) || slug.length > 120 || !validImage) {
    return NextResponse.json({ ok: false, error: "نام، slug یا تصویر دسته‌بندی معتبر نیست." }, { status: 400 });
  }
  try {
    const [row] = await db.insert(blogCategories).values({ name, slug, coverImage }).returning();
    return NextResponse.json({ ok: true, category: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این slug قبلاً استفاده شده" }, { status: 409 });
  }
}
