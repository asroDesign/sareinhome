import { NextResponse } from "next/server";
import { db } from "@/db";
import { categories, properties } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const { id } = await params;
  if (!/^\d+$/.test(id) || Number(id) < 1) return NextResponse.json({ ok: false }, { status: 400 });
  const data = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!data || typeof data !== "object" || Array.isArray(data)) return NextResponse.json({ ok: false, error: "اطلاعات دسته‌بندی نامعتبر است." }, { status: 400 });
  const patch: Partial<typeof categories.$inferInsert> = {};
  if ("name" in data) { if (typeof data.name !== "string" || !data.name.trim() || data.name.length > 120) return NextResponse.json({ ok: false, error: "نام دسته‌بندی نامعتبر است." }, { status: 400 }); patch.name = data.name.trim(); }
  if ("slug" in data) { if (typeof data.slug !== "string" || !/^[a-z0-9_-]{2,80}$/i.test(data.slug)) return NextResponse.json({ ok: false, error: "نامک دسته‌بندی نامعتبر است." }, { status: 400 }); patch.slug = data.slug; }
  if ("dealType" in data) { if (typeof data.dealType !== "string" || !["sale", "rent", "mortgage", "daily", "preSale"].includes(data.dealType)) return NextResponse.json({ ok: false, error: "نوع معامله نامعتبر است." }, { status: 400 }); patch.dealType = data.dealType; }
  if ("icon" in data) { if (typeof data.icon !== "string" || data.icon.length > 12) return NextResponse.json({ ok: false, error: "آیکون نامعتبر است." }, { status: 400 }); patch.icon = data.icon; }
  if ("coverImage" in data) { if (data.coverImage !== null && (typeof data.coverImage !== "string" || data.coverImage.length > 2000 || (!/^\/api\/media\/[0-9a-f-]{36}$/i.test(data.coverImage) && !/^https?:\/\//i.test(data.coverImage)))) return NextResponse.json({ ok: false, error: "تصویر دسته‌بندی نامعتبر است." }, { status: 400 }); patch.coverImage = data.coverImage as string | null; }
  if (!Object.keys(patch).length) return NextResponse.json({ ok: false, error: "تغییری برای ذخیره وجود ندارد." }, { status: 400 });
  const [row] = await db.update(categories).set(patch).where(eq(categories.id, Number(id))).returning();
  if (!row) return NextResponse.json({ ok: false }, { status: 404 });
  return NextResponse.json({ ok: true, category: row });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const { id } = await params;
  const [row] = await db.execute<{ c: number }>(sql`select count(*)::int as c from properties where category_id = ${Number(id)}`).then((r) => r.rows);
  if ((row?.c ?? 0) > 0) return NextResponse.json({ ok: false, error: `${row?.c ?? 0} آگهی به این دسته وابسته است` }, { status: 409 });
  void properties;
  await db.delete(categories).where(eq(categories.id, Number(id)));
  return NextResponse.json({ ok: true });
}
