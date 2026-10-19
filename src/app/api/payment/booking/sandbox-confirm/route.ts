import { isDemoMode } from "@/lib/demo";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, orders } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { settleBookingOrder } from "@/lib/booking-payment";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isDemoMode()) return NextResponse.json({ ok: false }, { status: 404 });

  if (process.env.ZARINPAL_MERCHANT_ID && process.env.ZARINPAL_SANDBOX !== "true") {
    return NextResponse.json({ ok: false, error: "تأیید آزمایشی درگاه غیرفعال است." }, { status: 404 });
  }
  const user = await getSessionUser();
  if (!user?.isVerified) return NextResponse.json({ ok: false, error: "احراز شماره موبایل لازم است." }, { status: 401 });
  const body = await req.json().catch(() => null) as { orderId?: number } | null;
  const orderId = Number(body?.orderId);
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order?.bookingId || order.userId !== user.id) return NextResponse.json({ ok: false, error: "پرداخت پیدا نشد." }, { status: 404 });
  const [booking] = await db.select().from(bookings).where(and(eq(bookings.id, order.bookingId), eq(bookings.guestPhone, user.phone))).limit(1);
  if (!booking || booking.status !== "confirmed" || order.status !== "pending") {
    return NextResponse.json({ ok: false, error: "رزرو هنوز آماده پرداخت نیست." }, { status: 409 });
  }
  const result = await settleBookingOrder(order.id, `SANDBOX-${order.id}`);
  if (!result.ok) return NextResponse.json({ ok: false, error: result.error }, { status: 409 });
  return NextResponse.json({ ok: true, bookingId: result.bookingId });
}
