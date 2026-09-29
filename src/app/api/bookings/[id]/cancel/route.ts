import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, orders, properties, users, walletTx } from "@/db/schema";
import { getSessionUser, normalizePhone } from "@/lib/auth";
import { postBookingRefund } from "@/lib/accounting";
import { notify } from "@/lib/notifications";
import { sendTemplateSms } from "@/lib/sms";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guest = await getSessionUser();
  if (!guest?.isVerified) return NextResponse.json({ ok: false, error: "برای لغو رزرو، ورود و تأیید شماره موبایل لازم است." }, { status: 401 });
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ ok: false, error: "شماره رزرو معتبر نیست." }, { status: 400 });
  const body = await req.json().catch(() => null) as { reason?: string } | null;
  const reason = String(body?.reason ?? "").trim().slice(0, 300);

  const result = await db.transaction(async (tx) => {
    const [row] = await tx.select({ booking: bookings, title: properties.title, hostId: properties.userId }).from(bookings)
      .innerJoin(properties, eq(properties.id, bookings.propertyId))
      .where(eq(bookings.id, id)).for("update").limit(1);
    if (!row || normalizePhone(row.booking.guestPhone) !== normalizePhone(guest.phone)) return { error: "رزرو متعلق به حساب شما نیست.", status: 404 } as const;
    const booking = row.booking;
    if (!["pending", "confirmed"].includes(booking.status) || ["cancelled", "completed"].includes(booking.status)) return { error: "این رزرو در وضعیت قابل لغو نیست.", status: 409 } as const;
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    if (booking.checkedInAt || booking.fundsReleasedAt || booking.checkIn.toISOString().slice(0, 10) <= today) return { error: "لغو آنلاین فقط تا پیش از روز ورود امکان‌پذیر است." , status: 409 } as const;

    let refundAmount = 0;
    if (booking.paymentStatus === "paid") {
      const [paidOrder] = await tx.select().from(orders).where(and(eq(orders.bookingId, id), eq(orders.status, "paid"))).orderBy(sql`${orders.createdAt} desc`).limit(1);
      if (!paidOrder || paidOrder.finalAmount <= 0) return { error: "سند پرداخت رزرو پیدا نشد؛ برای بررسی با پشتیبانی تماس بگیرید.", status: 409 } as const;
      refundAmount = paidOrder.finalAmount;
      const [walletBalance] = await tx.execute<{ balance: number }>(sql`
        select coalesce(sum(case when kind = 'withdraw' then -amount else amount end), 0)::bigint as balance
        from wallet_transactions where user_id = ${guest.id}
      `).then((result) => result.rows);
      const newBalance = Number(walletBalance?.balance ?? 0) + refundAmount;
      await tx.insert(walletTx).values({ userId: guest.id, kind: "refund", amount: refundAmount, balanceAfter: newBalance, description: `بازگشت وجه رزرو ${id}`, refId: `booking-cancel-${id}` });
      await tx.update(users).set({ walletBalance: newBalance }).where(eq(users.id, guest.id));
      await postBookingRefund(tx, booking, guest.id, refundAmount, guest.id);
    } else {
      await tx.update(orders).set({ status: "failed" }).where(and(eq(orders.bookingId, id), eq(orders.status, "pending")));
    }
    await tx.update(bookings).set({
      status: "cancelled", paymentStatus: booking.paymentStatus === "paid" ? "refunded" : booking.paymentStatus,
      cancelledAt: new Date(), cancellationReason: reason || "لغو توسط مهمان", refundAmount,
    }).where(and(eq(bookings.id, id), eq(bookings.status, booking.status)));
    return { booking, title: row.title, hostId: row.hostId, refundAmount } as const;
  });

  if ("error" in result) return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  if (result.hostId) {
    const [host] = await db.select().from(users).where(eq(users.id, result.hostId)).limit(1);
    if (host) {
      await sendTemplateSms("booking_cancelled_for_host", host.phone, { hostName: host.name, guestName: guest.name, bookingId: id, propertyTitle: result.title }).catch(() => null);
      await notify({ userId: host.id, kind: "booking_cancelled", title: "رزرو توسط مهمان لغو شد", body: `رزرو «${result.title}» لغو شد.`, url: "/host/bookings" }).catch(() => null);
    }
  }
  await sendTemplateSms("booking_cancelled_for_guest", guest.phone, { guestName: guest.name, bookingId: id }).catch(() => null);
  if (result.refundAmount > 0) {
    await notify({ userId: guest.id, kind: "booking_refunded", title: "رزرو لغو و مبلغ بازگشت داده شد", body: `${result.refundAmount.toLocaleString("fa-IR")} تومان به کیف پول شما افزوده شد.`, url: "/dashboard/wallet" }).catch(() => null);
  }
  return NextResponse.json({ ok: true, status: "cancelled", refundAmount: result.refundAmount, refundDestination: result.refundAmount > 0 ? "wallet" : null });
}
