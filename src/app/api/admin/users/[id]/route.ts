import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { getSessionUser, isValidIranianMobile, normalizePhone } from "@/lib/auth";

export const dynamic = "force-dynamic";

const roles = new Set(["user", "agency", "host", "admin"]);

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ ok: false, error: "شناسه کاربر معتبر نیست." }, { status: 400 });
  const data = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!data) return NextResponse.json({ ok: false, error: "اطلاعات کاربر نامعتبر است." }, { status: 400 });

  const update: Partial<typeof users.$inferInsert> = {};
  if (data.name !== undefined) {
    if (typeof data.name !== "string" || data.name.trim().length < 2 || data.name.trim().length > 128) return NextResponse.json({ ok: false, error: "نام باید بین ۲ تا ۱۲۸ نویسه باشد." }, { status: 400 });
    update.name = data.name.trim();
  }
  if (data.phone !== undefined) {
    if (typeof data.phone !== "string") return NextResponse.json({ ok: false, error: "شماره موبایل معتبر نیست." }, { status: 400 });
    const phone = normalizePhone(data.phone);
    if (!isValidIranianMobile(phone)) return NextResponse.json({ ok: false, error: "شماره موبایل معتبر نیست." }, { status: 400 });
    update.phone = phone;
  }
  if (data.email !== undefined) {
    if (data.email !== null && typeof data.email !== "string") return NextResponse.json({ ok: false, error: "ایمیل معتبر نیست." }, { status: 400 });
    const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
    if (email && (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return NextResponse.json({ ok: false, error: "ایمیل معتبر نیست." }, { status: 400 });
    update.email = email || null;
  }
  if (data.role !== undefined) {
    if (typeof data.role !== "string" || !roles.has(data.role)) return NextResponse.json({ ok: false, error: "نقش انتخاب‌شده معتبر نیست." }, { status: 400 });
    if (id === admin.id && data.role !== "admin") return NextResponse.json({ ok: false, error: "نقش حساب مدیر واردشده قابل تغییر نیست." }, { status: 400 });
    update.role = data.role;
  }
  if (data.isVerified !== undefined) {
    if (typeof data.isVerified !== "boolean") return NextResponse.json({ ok: false, error: "وضعیت تایید معتبر نیست." }, { status: 400 });
    update.isVerified = data.isVerified;
  }
  if (!Object.keys(update).length) return NextResponse.json({ ok: false, error: "تغییری برای ذخیره وجود ندارد." }, { status: 400 });

  try {
    const [row] = await db.update(users).set(update).where(eq(users.id, id)).returning({ id: users.id, name: users.name, phone: users.phone, email: users.email, role: users.role, isVerified: users.isVerified });
    if (!row) return NextResponse.json({ ok: false, error: "کاربر پیدا نشد." }, { status: 404 });
    return NextResponse.json({ ok: true, user: row });
  } catch {
    return NextResponse.json({ ok: false, error: "ذخیره انجام نشد؛ شماره موبایل ممکن است قبلاً ثبت شده باشد." }, { status: 409 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ ok: false, error: "شناسه کاربر معتبر نیست." }, { status: 400 });
  if (id === admin.id) return NextResponse.json({ ok: false, error: "حساب مدیر واردشده را نمی‌توان حذف کرد." }, { status: 400 });
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.id, id)).limit(1);
  if (!existing) return NextResponse.json({ ok: false, error: "کاربر پیدا نشد." }, { status: 404 });
  const [row] = await db.execute<{ c: number }>(sql`select count(*)::int as c from properties where user_id = ${id}`).then((r) => r.rows);
  if ((row?.c ?? 0) > 0) return NextResponse.json({ ok: false, error: `این کاربر ${row?.c} آگهی دارد` }, { status: 409 });
  try {
    await db.delete(users).where(eq(users.id, id));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "این حساب به سوابق دیگری متصل است و حذف نمی‌شود." }, { status: 409 });
  }
}
