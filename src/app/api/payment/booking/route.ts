import { isDemoMode } from "@/lib/demo";
import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, orders } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isDemoMode() && (!process.env.ZARINPAL_MERCHANT_ID || process.env.ZARINPAL_SANDBOX === "true")) {
    return NextResponse.json({ ok: false, error: "درگاه پرداخت واقعی هنوز پیکربندی نشده است." }, { status: 503 });
  }

  const user = await getSessionUser();
  if (!user?.isVerified) return NextResponse.json({ ok: false, error: "احراز شماره موبایل لازم است." }, { status: 401 });
  const body = await req.json().catch(() => null) as { bookingId?: number } | null;
  const bookingId = Number(body?.bookingId);
  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) return NextResponse.json({ ok: false, error: "کد رزرو نامعتبر است." }, { status: 400 });

  const [booking] = await db.select().from(bookings).where(and(eq(bookings.id, bookingId), eq(bookings.guestPhone, user.phone))).limit(1);
  if (!booking) return NextResponse.json({ ok: false, error: "رزرو پیدا نشد." }, { status: 404 });
  if (booking.status !== "confirmed") return NextResponse.json({ ok: false, error: "ابتدا باید میزبان رزرو را تأیید کند." }, { status: 409 });
  if (booking.paymentStatus === "paid") return NextResponse.json({ ok: false, error: "این رزرو قبلاً پرداخت شده است." }, { status: 409 });
  if (booking.amountDueNow <= 0) return NextResponse.json({ ok: false, error: "مبلغ قابل پرداخت معتبر نیست." }, { status: 400 });

  const [existing] = await db.select().from(orders)
    .where(and(eq(orders.bookingId, booking.id), eq(orders.status, "pending")))
    .orderBy(desc(orders.createdAt)).limit(1);
  const order = existing ?? (await db.insert(orders).values({
    userId: user.id,
    propertyId: booking.propertyId,
    bookingId: booking.id,
    amount: booking.amountDueNow,
    discountAmount: 0,
    tax: 0,
    finalAmount: booking.amountDueNow,
    gateway: "zarinpal",
    status: "pending",
  }).returning())[0];

  const merchantId = process.env.ZARINPAL_MERCHANT_ID;
  const sandbox = !merchantId;
  if (sandbox) {
    const authority = order.gatewayAuthority || `S${crypto.randomUUID().replaceAll("-", "").slice(0, 30)}`;
    if (!order.gatewayAuthority) await db.update(orders).set({ gatewayAuthority: authority }).where(eq(orders.id, order.id));
    return NextResponse.json({ ok: true, orderId: order.id, mode: "sandbox", paymentUrl: `/payment/booking-sandbox?orderId=${order.id}` });
  }

  if (order.gatewayAuthority) {
    const startPayHost = process.env.ZARINPAL_SANDBOX === "true" ? "https://sandbox.zarinpal.com" : "https://www.zarinpal.com";
    return NextResponse.json({ ok: true, orderId: order.id, mode: "live", paymentUrl: `${startPayHost}/pg/StartPay/${order.gatewayAuthority}` });
  }

  const callback = new URL("/api/payment/booking/callback", process.env.APP_URL || new URL(req.url).origin);
  callback.searchParams.set("orderId", String(order.id));
  const useSandbox = process.env.ZARINPAL_SANDBOX === "true";
  const apiBase = useSandbox ? "https://sandbox.zarinpal.com/pg/v4/payment" : "https://api.zarinpal.com/pg/v4/payment";
  try {
    const response = await fetch(`${apiBase}/request.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        merchant_id: merchantId,
        amount: booking.amountDueNow * 10,
        callback_url: callback.toString(),
        description: `پرداخت رزرو شماره ${booking.id}`,
        metadata: { mobile: user.phone },
      }),
    });
    const result = await response.json().catch(() => null) as { data?: { code?: number; authority?: string }; errors?: unknown } | null;
    const authority = result?.data?.authority;
    if (!response.ok || result?.data?.code !== 100 || !authority) {
      await db.update(orders).set({ status: "failed" }).where(eq(orders.id, order.id));
      return NextResponse.json({ ok: false, error: "اتصال به درگاه زرین‌پال برقرار نشد." }, { status: 502 });
    }
    await db.update(orders).set({ gatewayAuthority: authority }).where(eq(orders.id, order.id));
    const startPayHost = useSandbox ? "https://sandbox.zarinpal.com" : "https://www.zarinpal.com";
    return NextResponse.json({ ok: true, orderId: order.id, mode: "live", paymentUrl: `${startPayHost}/pg/StartPay/${authority}` });
  } catch {
    await db.update(orders).set({ status: "failed" }).where(eq(orders.id, order.id));
    return NextResponse.json({ ok: false, error: "درخواست پرداخت ناموفق بود؛ دوباره تلاش کنید." }, { status: 502 });
  }
}

// Read-only status endpoint. Payment completion only happens in the gateway callback.
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user?.isVerified) return NextResponse.json({ ok: false, error: "احراز هویت لازم است." }, { status: 401 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  const [booking] = await db.select({ id: bookings.id, status: bookings.status, paymentStatus: bookings.paymentStatus })
    .from(bookings).where(and(eq(bookings.id, id), eq(bookings.guestPhone, user.phone))).limit(1);
  if (!booking) return NextResponse.json({ ok: false, error: "رزرو پیدا نشد." }, { status: 404 });
  return NextResponse.json({ ok: true, booking });
}
