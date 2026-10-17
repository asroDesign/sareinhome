import { NextResponse } from "next/server";
import { db } from "@/db";
import { hostRequests, users } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { getSessionUser, isValidIranianMobile, normalizePhone } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "لطفاً وارد شوید" }, { status: 401 });
  const [row] = await db
    .select()
    .from(hostRequests)
    .where(eq(hostRequests.userId, user.id))
    .orderBy(desc(hostRequests.createdAt))
    .limit(1);
  return NextResponse.json({ ok: true, request: row ?? null, isHost: user.role === "host" || user.role === "admin" });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "لطفاً ابتدا وارد شوید" }, { status: 401 });

  const data = (await req.json().catch(() => null)) as {
    fullName?: string; phone?: string; email?: string;
    propertyType?: string; city?: string; address?: string;
    experience?: string; message?: string;
  } | null;
  const fullName = String(data?.fullName ?? "").trim();
  const phone = normalizePhone(String(data?.phone ?? ""));
  const email = String(data?.email ?? "").trim();
  if (fullName.length < 2 || fullName.length > 200) return NextResponse.json({ ok: false, error: "نام و نام خانوادگی را کامل وارد کنید." }, { status: 400 });
  if (!isValidIranianMobile(phone)) return NextResponse.json({ ok: false, error: "شماره موبایل معتبر وارد کنید." }, { status: 400 });
  if (email.length > 200 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return NextResponse.json({ ok: false, error: "نشانی ایمیل معتبر وارد کنید." }, { status: 400 });

  // Don't allow duplicate pending
  const [pending] = await db
    .select()
    .from(hostRequests)
    .where(and(eq(hostRequests.userId, user.id), eq(hostRequests.status, "pending")))
    .limit(1);
  if (pending) return NextResponse.json({ ok: false, error: "درخواست قبلی شما هنوز در حال بررسی است" }, { status: 409 });

  try {
    const [row] = await db.insert(hostRequests).values({
      userId: user.id,
      fullName,
      phone,
      email: email || null,
      propertyType: String(data?.propertyType ?? "").slice(0, 80) || null,
      city: String(data?.city ?? "").trim().slice(0, 120) || null,
      address: String(data?.address ?? "").trim().slice(0, 2000) || null,
      experience: String(data?.experience ?? "").trim().slice(0, 4000) || null,
      message: String(data?.message ?? "").trim().slice(0, 4000) || null,
      status: "pending",
    }).returning();

    return NextResponse.json({ ok: true, request: row }, { status: 201 });
  } catch (error) {
    console.error("host request submission failed", error);
    return NextResponse.json({ ok: false, error: "ثبت درخواست انجام نشد. لطفاً چند لحظه دیگر دوباره تلاش کنید." }, { status: 500 });
  }
}

// Admin actions live in /api/admin/host-requests/[id]
export async function PATCH() {
  return NextResponse.json({ ok: false, error: "از پنل مدیریت استفاده کنید" }, { status: 403 });
}
export async function DELETE() {
  void users;
  return NextResponse.json({ ok: false }, { status: 403 });
}
