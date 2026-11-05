import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, properties, users, walletTx } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { sendTemplateSms } from "@/lib/sms";
import { notify } from "@/lib/notifications";
import { postBookingRefund } from "@/lib/accounting";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const id = Number((await params).id);
  const patch = await req.json().catch(() => null) as { status?: string; reason?: string } | null;
  const statuses = ["pending", "confirmed", "completed", "cancelled"] as const;
  if (!Number.isSafeInteger(id) || id <= 0 || !statuses.includes(patch?.status as (typeof statuses)[number])) {
    return NextResponse.json({ ok: false, error: "وضعیت رزرو معتبر نیست." }, { status: 400 });
  }
  const newStatus = patch!.status as (typeof statuses)[number];
  const cancellationReason = String(patch?.reason ?? "").trim().slice(0, 300);

  const result = await db.transaction(async (tx) => {
    const [before] = await tx.select().from(bookings).where(eq(bookings.id, id)).for("update").limit(1);
    if (!before) return { error: "رزرو پیدا نشد.", status: 404 } as const;
    if (before.status === "cancelled" && newStatus !== "cancelled") return { error: "رزرو لغوشده قابل بازگردانی نیست.", status: 409 } as const;
    let paymentStatus = before.paymentStatus;
    let refundAmount = 0;
    if (newStatus === "cancelled" && before.paymentStatus === "paid") {
      if (before.checkedInAt || before.fundsReleasedAt) return { error: "پس از پذیرش مهمان، لغو و بازپرداخت خودکار ممکن نیست.", status: 409 } as const;
      const [guest] = await tx.select().from(users).where(eq(users.phone, before.guestPhone)).limit(1);
      if (!guest) return { error: "حساب مهمان برای ثبت بازپرداخت پیدا نشد.", status: 409 } as const;
      const [balanceRow] = await tx.execute<{ balance: number | null }>(sql`
        select coalesce(sum(case when kind='withdraw' then -amount else amount end),0)::bigint as balance
        from wallet_transactions where user_id=${guest.id}
      `).then((r) => r.rows);
      refundAmount = before.amountDueNow;
      const newBalance = Number(balanceRow?.balance ?? 0) + refundAmount;
      if (refundAmount > 0) {
        await tx.insert(walletTx).values({ userId: guest.id, kind: "refund", amount: refundAmount, balanceAfter: newBalance, description: `بازپرداخت کنسلی رزرو ${before.id}`, refId: `booking-cancel-${before.id}` });
        await tx.update(users).set({ walletBalance: newBalance }).where(eq(users.id, guest.id));
        await postBookingRefund(tx, before, guest.id, refundAmount, admin.id);
      }
      paymentStatus = "refunded";
    }
    const [row] = await tx.update(bookings).set({
      status: newStatus, paymentStatus,
      cancelledAt: newStatus === "cancelled" ? before.cancelledAt ?? new Date() : null,
      cancellationReason: newStatus === "cancelled" ? cancellationReason || before.cancellationReason || "لغو توسط مدیریت" : null,
      refundAmount: newStatus === "cancelled" ? (refundAmount || before.refundAmount) : before.refundAmount,
    }).where(eq(bookings.id, id)).returning();
    return { before, row, refundAmount } as const;
  });
  if ("error" in result) return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  const { before, row } = result;

  // Fire cancellation events if status changed to cancelled
  if (before && before.status !== "cancelled" && newStatus === "cancelled") {
    const [prop] = await db.select().from(properties).where(eq(properties.id, row.propertyId)).limit(1);

    // SMS + push to guest
    await sendTemplateSms("booking_cancelled_for_guest", row.guestPhone, {
      guestName: row.guestName, bookingId: row.id,
    }).catch(() => null);

    const [guest] = await db.select().from(users).where(eq(users.phone, row.guestPhone)).limit(1);
    if (guest && result.refundAmount > 0) await notify({ userId: guest.id, kind: "booking_refunded", title: "رزرو لغو و مبلغ بازپرداخت شد", body: `${result.refundAmount.toLocaleString("fa-IR")} تومان به کیف پول شما بازگشت داده شد.`, url: "/dashboard/wallet" }).catch(() => null);

    // SMS + push to host
    if (row.hostId) {
      const [host] = await db.select().from(users).where(eq(users.id, row.hostId)).limit(1);
      if (host) {
        await sendTemplateSms("booking_cancelled_for_host", host.phone, {
          hostName: host.name, guestName: row.guestName, bookingId: row.id,
          propertyTitle: prop?.title ?? "-",
        });
        await notify({
          userId: host.id, kind: "booking_cancelled",
          title: "رزرو لغو شد",
          body: `رزرو #${row.id} — ${prop?.title ?? ""}`,
          url: "/host/bookings", icon: "/icon-192.png",
        });
      }
    }
  }

  return NextResponse.json({ ok: true, booking: row });
}
