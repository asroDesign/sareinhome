import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bookingCancellationRequests, bookings, properties } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { hostCanOperate } from "@/lib/host-access";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const host = await getSessionUser();
  if (!host || !["host", "admin"].includes(host.role)) {
    return NextResponse.json({ ok: false, error: "دسترسی غیرمجاز" }, { status: 403 });
  }
  if (host.role !== "admin" && !(await hostCanOperate(host.id))) return NextResponse.json({ ok: false, error: "تا تأیید احراز هویت امکان مدیریت رزروها نیست." }, { status: 403 });
  const data = (await req.json().catch(() => null)) as { bookingId?: number; reason?: string } | null;
  const bookingId = Number(data?.bookingId);
  const reason = data?.reason?.trim();
  if (!bookingId || !reason || reason.length < 5) {
    return NextResponse.json({ ok: false, error: "دلیل کنسلی را حداقل در ۵ کاراکتر وارد کنید" }, { status: 400 });
  }

  const [booking] = await db
    .select({ id: bookings.id, status: bookings.status, hostId: bookings.hostId, ownerId: properties.userId, checkedInAt: bookings.checkedInAt, fundsReleasedAt: bookings.fundsReleasedAt })
    .from(bookings)
    .innerJoin(properties, eq(bookings.propertyId, properties.id))
    .where(eq(bookings.id, bookingId))
    .limit(1);
  if (!booking || (host.role !== "admin" && booking.ownerId !== host.id && booking.hostId !== host.id)) {
    return NextResponse.json({ ok: false, error: "رزرو متعلق به شما نیست" }, { status: 404 });
  }
  if (["cancelled", "completed"].includes(booking.status)) {
    return NextResponse.json({ ok: false, error: "برای این رزرو امکان ثبت درخواست کنسلی وجود ندارد" }, { status: 409 });
  }
  if (booking.checkedInAt || booking.fundsReleasedAt) return NextResponse.json({ ok: false, error: "پس از پذیرش مهمان امکان درخواست لغو آنلاین وجود ندارد." }, { status: 409 });

  const existing = await db.select().from(bookingCancellationRequests)
    .where(eq(bookingCancellationRequests.bookingId, bookingId)).limit(1);
  if (existing.length) {
    return NextResponse.json({ ok: false, error: "برای این رزرو قبلاً درخواست کنسلی ثبت شده است" }, { status: 409 });
  }

  const [request] = await db.insert(bookingCancellationRequests).values({
    bookingId, hostId: host.id, reason,
  }).returning();
  return NextResponse.json({ ok: true, request });
}
