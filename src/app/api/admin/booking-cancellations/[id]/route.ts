import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookingCancellationRequests, bookings, properties, users, walletTx } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { notify } from "@/lib/notifications";
import { formatPrice } from "@/lib/format";
import { postBookingRefund } from "@/lib/accounting";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی غیرمجاز" }, { status: 403 });
  const requestId = Number((await params).id);
  const data = (await req.json().catch(() => null)) as { decision?: "approved" | "rejected"; reason?: string } | null;
  if (!requestId || !data?.decision || !["approved", "rejected"].includes(data.decision)) {
    return NextResponse.json({ ok: false, error: "درخواست نامعتبر" }, { status: 400 });
  }
  if (data.decision === "rejected" && !data.reason?.trim()) {
    return NextResponse.json({ ok: false, error: "علت رد درخواست را وارد کنید" }, { status: 400 });
  }

  const result = await db.transaction(async (tx) => {
    const [request] = await tx
      .select({ request: bookingCancellationRequests, booking: bookings, propertyTitle: properties.title })
      .from(bookingCancellationRequests)
      .innerJoin(bookings, eq(bookingCancellationRequests.bookingId, bookings.id))
      .leftJoin(properties, eq(bookings.propertyId, properties.id))
      .where(and(eq(bookingCancellationRequests.id, requestId), eq(bookingCancellationRequests.status, "pending")))
      .limit(1);
    if (!request) return { error: "این درخواست قبلاً بررسی شده یا وجود ندارد", status: 409 } as const;
    if (data.decision === "approved" && (request.booking.checkedInAt || request.booking.fundsReleasedAt)) {
      return { error: "پس از ثبت پذیرش مهمان، لغو و بازپرداخت خودکار ممکن نیست؛ این مورد باید دستی بررسی شود.", status: 409 } as const;
    }

    if (data.decision === "rejected") {
      await tx.update(bookingCancellationRequests).set({
        status: "rejected", rejectionReason: data.reason!.trim(), reviewedBy: admin.id, reviewedAt: new Date(),
      }).where(and(eq(bookingCancellationRequests.id, requestId), eq(bookingCancellationRequests.status, "pending")));
      return { request, decision: "rejected" as const, refundAmount: 0, guestId: null };
    }

    let guestId: number | null = null;
    let refundAmount = 0;
    if (request.booking.paymentStatus === "paid" && request.booking.amountDueNow > 0) {
      const [guest] = await tx.select().from(users).where(eq(users.phone, request.booking.guestPhone)).limit(1);
      if (!guest) return { error: "کاربر رزروکننده در سامانه یافت نشد؛ بازپرداخت خودکار ممکن نیست", status: 409 } as const;
      guestId = guest.id;
      refundAmount = request.booking.amountDueNow;
      const [balanceRow] = await tx.execute<{ bal: number | null }>(sql`
        select coalesce(sum(case when kind = 'withdraw' then -amount else amount end), 0)::bigint::int as bal
        from wallet_transactions where user_id = ${guest.id}
      `).then((r) => r.rows);
      const newBalance = (balanceRow?.bal ?? 0) + refundAmount;
      await tx.insert(walletTx).values({
        userId: guest.id, kind: "refund", amount: refundAmount, balanceAfter: newBalance,
        description: `بازپرداخت کنسلی رزرو ${request.booking.id}`, refId: `booking-cancel-${request.booking.id}`,
      });
      await tx.update(users).set({ walletBalance: newBalance }).where(eq(users.id, guest.id));
      await postBookingRefund(tx, request.booking, guest.id, refundAmount, admin.id);
    }

    await tx.update(bookings).set({
      status: "cancelled", paymentStatus: request.booking.paymentStatus === "paid" ? "refunded" : request.booking.paymentStatus,
      cancelledAt: new Date(), cancellationReason: request.request.reason, refundAmount,
    }).where(eq(bookings.id, request.booking.id));
    await tx.update(bookingCancellationRequests).set({
      status: "approved", reviewedBy: admin.id, reviewedAt: new Date(), rejectionReason: null,
    }).where(and(eq(bookingCancellationRequests.id, requestId), eq(bookingCancellationRequests.status, "pending")));
    return { request, decision: "approved" as const, refundAmount, guestId };
  });

  if ("error" in result) return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  const title = result.request.propertyTitle ?? `رزرو #${result.request.booking.id}`;
  await notify({
    userId: result.request.request.hostId,
    kind: result.decision === "approved" ? "booking_cancel_approved" : "booking_cancel_rejected",
    title: result.decision === "approved" ? "درخواست کنسلی تأیید شد" : "درخواست کنسلی تأیید نشد",
    body: result.decision === "approved"
      ? `رزرو «${title}» لغو شد${result.refundAmount ? ` و ${formatPrice(result.refundAmount)} به کیف پول مهمان بازگشت.` : "."}`
      : `درخواست کنسلی رزرو «${title}» رد شد: ${data.reason}`,
    url: "/host/bookings",
  });
  if (result.decision === "approved" && result.guestId) {
    await notify({
      userId: result.guestId, kind: "booking_refunded", title: "رزرو لغو و مبلغ بازپرداخت شد",
      body: `${formatPrice(result.refundAmount)} بابت رزرو #${result.request.booking.id} به کیف پول شما اضافه شد.`,
      url: "/dashboard/wallet",
    });
  }
  return NextResponse.json({ ok: true, decision: result.decision, refundAmount: result.refundAmount });
}
