import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSessionUser, isValidIranianMobile, normalizePhone } from "@/lib/auth";

export const dynamic = "force-dynamic";

const roles = new Set(["user", "agency", "host", "admin"]);

export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });

  const data = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!data) return NextResponse.json({ ok: false, error: "اطلاعات کاربر نامعتبر است." }, { status: 400 });
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const phone = typeof data.phone === "string" ? normalizePhone(data.phone) : "";
  const email = typeof data.email === "string" && data.email.trim() ? data.email.trim().toLowerCase() : null;
  const role = typeof data.role === "string" ? data.role : "user";
  const isVerified = typeof data.isVerified === "boolean" ? data.isVerified : false;

  if (name.length < 2 || name.length > 128) return NextResponse.json({ ok: false, error: "نام باید بین ۲ تا ۱۲۸ نویسه باشد." }, { status: 400 });
  if (!isValidIranianMobile(phone)) return NextResponse.json({ ok: false, error: "شماره موبایل معتبر نیست." }, { status: 400 });
  if (email && (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return NextResponse.json({ ok: false, error: "ایمیل معتبر نیست." }, { status: 400 });
  if (!roles.has(role)) return NextResponse.json({ ok: false, error: "نقش انتخاب‌شده معتبر نیست." }, { status: 400 });

  try {
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.phone, phone)).limit(1);
    if (existing) return NextResponse.json({ ok: false, error: "این شماره موبایل قبلاً ثبت شده است." }, { status: 409 });
    const [user] = await db.insert(users).values({ name, phone, email, role, isVerified }).returning({ id: users.id });
    return NextResponse.json({ ok: true, user }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false, error: "ایجاد کاربر انجام نشد. شماره موبایل را بررسی کنید." }, { status: 409 });
  }
}
