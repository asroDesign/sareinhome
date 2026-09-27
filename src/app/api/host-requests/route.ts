import { NextResponse } from "next/server";
import { db } from "@/db";
import { hostRequests, users } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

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
  if (!data?.fullName || !data.phone) return NextResponse.json({ ok: false, error: "نام و شماره الزامی است" }, { status: 400 });

  // Don't allow duplicate pending
  const [pending] = await db
    .select()
    .from(hostRequests)
    .where(and(eq(hostRequests.userId, user.id), eq(hostRequests.status, "pending")))
    .limit(1);
  if (pending) return NextResponse.json({ ok: false, error: "درخواست قبلی شما هنوز در حال بررسی است" }, { status: 409 });

  const [row] = await db.insert(hostRequests).values({
    userId: user.id,
    fullName: data.fullName,
    phone: data.phone,
    email: data.email ?? null,
    propertyType: data.propertyType ?? null,
    city: data.city ?? null,
    address: data.address ?? null,
    experience: data.experience ?? null,
    message: data.message ?? null,
    status: "pending",
  }).returning();

  return NextResponse.json({ ok: true, request: row });
}

// Admin actions live in /api/admin/host-requests/[id]
export async function PATCH() {
  return NextResponse.json({ ok: false, error: "از پنل مدیریت استفاده کنید" }, { status: 403 });
}
export async function DELETE() {
  void users;
  return NextResponse.json({ ok: false }, { status: 403 });
}
