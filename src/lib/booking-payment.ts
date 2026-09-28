import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { bookings, orders } from "@/db/schema";
import { postBookingPayment } from "@/lib/accounting";

export async function settleBookingOrder(orderId: number, referenceId: string) {
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update").limit(1);
    if (!order?.bookingId) return { ok: false as const, error: "رزرو پرداخت پیدا نشد." };
    if (order.status === "paid") return { ok: true as const, bookingId: order.bookingId };

    const [booking] = await tx.select().from(bookings).where(eq(bookings.id, order.bookingId)).for("update").limit(1);
    if (!booking || booking.status !== "confirmed" || booking.paymentStatus !== "unpaid") {
      return { ok: false as const, error: "رزرو برای پرداخت تأیید نشده است." };
    }

    const [paidOrder] = await tx.update(orders).set({ status: "paid", gatewayRefId: referenceId || null })
      .where(and(eq(orders.id, orderId), eq(orders.status, "pending"))).returning({ id: orders.id });
    if (!paidOrder) return { ok: false as const, error: "وضعیت پرداخت تغییر کرده است." };
    await postBookingPayment(tx, booking, order.finalAmount, order.userId);
    await tx.update(bookings).set({ paymentStatus: "paid", reservationCode: booking.reservationCode ?? randomBytes(10).toString("hex").toUpperCase() }).where(and(eq(bookings.id, booking.id), eq(bookings.paymentStatus, "unpaid")));

    return { ok: true as const, bookingId: booking.id };
  });
}
