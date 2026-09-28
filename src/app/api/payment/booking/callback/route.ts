import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, orders } from "@/db/schema";
import { settleBookingOrder } from "@/lib/booking-payment";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const orderId = Number(url.searchParams.get("orderId"));
  const authority = url.searchParams.get("Authority") ?? "";
  const status = url.searchParams.get("Status");
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  const base = process.env.APP_URL || url.origin;
  if (!order?.bookingId || !authority || order.gatewayAuthority !== authority) {
    return NextResponse.redirect(new URL(`/payment/success?status=failed`, base));
  }
  if (order.status === "paid") return NextResponse.redirect(new URL(`/payment/success?bookingId=${order.bookingId}&status=success`, base));
  if (status !== "OK" || !process.env.ZARINPAL_MERCHANT_ID) {
    await db.update(orders).set({ status: "failed" }).where(and(eq(orders.id, order.id), eq(orders.status, "pending")));
    return NextResponse.redirect(new URL(`/payment/success?bookingId=${order.bookingId}&status=failed`, base));
  }

  const sandbox = process.env.ZARINPAL_SANDBOX === "true";
  const apiBase = sandbox ? "https://sandbox.zarinpal.com/pg/v4/payment" : "https://api.zarinpal.com/pg/v4/payment";
  try {
    const response = await fetch(`${apiBase}/verify.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({ merchant_id: process.env.ZARINPAL_MERCHANT_ID, amount: order.finalAmount * 10, authority }),
    });
    const result = await response.json().catch(() => null) as { data?: { code?: number; ref_id?: number | string } } | null;
    if (response.ok && (result?.data?.code === 100 || result?.data?.code === 101)) {
      const settled = await settleBookingOrder(order.id, String(result.data.ref_id ?? ""));
      if (settled.ok) return NextResponse.redirect(new URL(`/payment/success?bookingId=${settled.bookingId}&status=success`, base));
    }
  } catch {
    // Leave the order pending so the guest can retry the callback through the gateway.
  }

  await db.update(orders).set({ status: "failed" }).where(and(eq(orders.id, order.id), eq(orders.status, "pending")));
  await db.update(bookings).set({ paymentStatus: "unpaid" }).where(and(eq(bookings.id, order.bookingId), eq(bookings.paymentStatus, "unpaid")));
  return NextResponse.redirect(new URL(`/payment/success?bookingId=${order.bookingId}&status=failed`, base));
}
