import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookingPricing, bookings, properties, users, walletTx } from "@/db/schema";
import { and, eq, gt, inArray, lt, or, sql } from "drizzle-orm";
import { sendTemplateSms } from "@/lib/sms";
import { notify } from "@/lib/notifications";
import { formatJalali } from "@/lib/jalali";
import { formatPrice } from "@/lib/format";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const data = (await req.json().catch(() => null)) as {
    propertyId?: number; guestName?: string; guestPhone?: string;
    checkIn?: string; checkOut?: string; guestCount?: number; carCount?: number;
    paymentMethod?: "wallet" | "gateway";
  } | null;
  if (!data?.propertyId || !data.checkIn || !data.checkOut || !data.guestName || !data.guestPhone) {
    return NextResponse.json({ ok: false, error: "اطلاعات ناقص" }, { status: 400 });
  }
  const [prop] = await db.select().from(properties).where(eq(properties.id, data.propertyId)).limit(1);
  if (!prop) return NextResponse.json({ ok: false, error: "ملک یافت نشد" }, { status: 404 });

  const price = prop.dailyPrice ?? 0;
  if (price === 0) return NextResponse.json({ ok: false, error: "این ملک برای رزرو روزانه نیست" }, { status: 400 });

  if (prop.maxGuests && data.guestCount && data.guestCount > prop.maxGuests) {
    return NextResponse.json({ ok: false, error: `حداکثر ظرفیت این اقامتگاه ${prop.maxGuests} نفر است` }, { status: 400 });
  }
  if (prop.maxCars && data.carCount && data.carCount > prop.maxCars) {
    return NextResponse.json({ ok: false, error: `حداکثر ظرفیت پارکینگ ${prop.maxCars} خودرو است` }, { status: 400 });
  }

  const inD = new Date(data.checkIn);
  const outD = new Date(data.checkOut);
  if (!(outD > inD)) return NextResponse.json({ ok: false, error: "تاریخ خروج باید بعد از ورود باشد" }, { status: 400 });

  const nights = Math.max(1, Math.round((+outD - +inD) / 86400000));
  const dates = Array.from({ length: nights }, (_, i) => {
    const d = new Date(inD); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10);
  });
  const calendar = dates.length ? await db.select().from(bookingPricing).where(and(
    eq(bookingPricing.propertyId, prop.id), inArray(bookingPricing.date, dates),
  )) : [];
  if (calendar.some((d) => d.isBlocked)) return NextResponse.json({ ok: false, error: "یک یا چند روز انتخابی توسط میزبان مسدود شده است" }, { status: 409 });
  const byDate = new Map(calendar.map((d) => [d.date, d]));
  const total = dates.reduce((sum, date) => sum + (byDate.get(date)?.price ?? price), 0);

  // Check for overlapping confirmed bookings
  const conflicts = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(and(
      eq(bookings.propertyId, prop.id),
      eq(bookings.status, "confirmed"),
      or(and(lt(bookings.checkIn, outD), gt(bookings.checkOut, inD)))!,
    ))
    .limit(1);
  if (conflicts.length > 0) {
    return NextResponse.json({ ok: false, error: "این تاریخ‌ها قبلاً رزرو شده است" }, { status: 409 });
  }

  const commissionRate = prop.bookingCommissionRate ?? 10;
  const commission = Math.round((total * commissionRate) / 100);
  const hostShare = total - commission;
  const requiresApproval = calendar.some((d) => d.requiresApproval);
  const commissionOnlyTotal = dates.reduce((sum, date) => {
    const day = byDate.get(date); return sum + (day?.commissionOnly ? day.price : 0);
  }, 0);
  const remainingAtProperty = Math.round(commissionOnlyTotal * (100 - commissionRate) / 100);
  const amountDueNow = total - remainingAtProperty;
  const currentUser = await getSessionUser();
  const paymentMethod = data.paymentMethod ?? "gateway";
  if (paymentMethod === "wallet" && (!currentUser || currentUser.phone !== data.guestPhone)) {
    return NextResponse.json({ ok: false, error: "برای پرداخت از کیف پول با شماره رزروکننده وارد شوید" }, { status: 401 });
  }

  const [row] = await db
    .insert(bookings)
    .values({
      propertyId: prop.id, hostId: prop.userId,
      guestName: data.guestName, guestPhone: data.guestPhone,
      checkIn: inD, checkOut: outD,
      guestCount: data.guestCount ?? 1, carCount: data.carCount ?? 0,
      nights, pricePerNight: price, total, commissionRate, commission, hostShare,
      status: requiresApproval ? "pending" : "confirmed", paymentStatus: "unpaid",
      paymentMethod, amountDueNow, remainingAtProperty,
    })
    .returning();

  if (paymentMethod === "wallet" && currentUser) {
    const [guestBal] = await db.execute<{ bal: number | null }>(sql`
      select coalesce(sum(case when kind = 'withdraw' then -amount else amount end), 0)::bigint::int as bal
      from wallet_transactions where user_id = ${currentUser.id}
    `).then((r) => r.rows);
    if ((guestBal?.bal ?? 0) < amountDueNow) {
      await db.delete(bookings).where(eq(bookings.id, row.id));
      return NextResponse.json({ ok: false, error: "موجودی کیف پول کافی نیست" }, { status: 400 });
    }
    await db.insert(walletTx).values({ userId: currentUser.id, kind: "withdraw", amount: amountDueNow,
      balanceAfter: (guestBal?.bal ?? 0) - amountDueNow, description: `پرداخت رزرو ${row.id}`, refId: String(row.id) });
    await db.update(users).set({ walletBalance: (guestBal?.bal ?? 0) - amountDueNow }).where(eq(users.id, currentUser.id));
    await db.update(bookings).set({ paymentStatus: "paid" }).where(eq(bookings.id, row.id));
  }

  // Credit host only when an instant booking is already paid.
  if (prop.userId && paymentMethod === "wallet" && !requiresApproval) {
    const [balRow] = await db.execute<{ bal: number | null }>(sql`
      select coalesce(sum(case when kind = 'withdraw' then -amount else amount end), 0)::bigint::int as bal
      from wallet_transactions where user_id = ${prop.userId}
    `).then((r) => r.rows);
    const currentBalance = balRow?.bal ?? 0;
    await db.insert(walletTx).values({
      userId: prop.userId, kind: "booking", amount: hostShare,
      balanceAfter: currentBalance + hostShare,
      description: `درآمد رزرو ${nights} شب — کد رزرو ${row.id} (کمیسیون ${commissionRate}٪)`,
      refId: String(row.id),
    });
  }

  // ─── Notifications & SMS to host ───────────────────────────────
  let hostName = "میزبان";
  if (prop.userId) {
    const [host] = await db.select().from(users).where(eq(users.id, prop.userId)).limit(1);
    if (host) {
      hostName = host.name;
      // In-app + push notification
      await notify({
        userId: host.id, kind: "booking_new",
        title: "🏖️ رزرو جدید در اقامتگاه شما!",
        body: `${data.guestName} از ${formatJalali(inD)} تا ${formatJalali(outD)} (${nights} شب) — سهم شما: ${formatPrice(hostShare)}`,
        url: `/host/bookings`, icon: "📅",
      });
      // Two-step SMS: request + payment (in this flow they happen together)
      await sendTemplateSms("booking_new_for_host", host.phone, {
        hostName: host.name, guestName: data.guestName,
        checkIn: formatJalali(inD), checkOut: formatJalali(outD),
        nights: nights, propertyTitle: prop.title,
      });
      await sendTemplateSms("booking_paid_for_host", host.phone, {
        hostName: host.name, guestName: data.guestName,
        propertyTitle: prop.title, hostShare: hostShare.toLocaleString("en-US"),
      });
    }
  }

  // ─── SMS to guest ──────────────────────────────────────────────
  await sendTemplateSms("booking_confirmed_for_guest", data.guestPhone, {
    guestName: data.guestName, bookingId: row.id,
    propertyTitle: prop.title,
    checkIn: formatJalali(inD), checkOut: formatJalali(outD),
    total: total.toLocaleString("en-US"),
  });

  // If the guest is a logged-in user, add in-app notification too
  if (currentUser && currentUser.phone === data.guestPhone) {
    await notify({
      userId: currentUser.id, kind: "booking_new",
      title: "🎉 رزرو شما تایید شد",
      body: `کد رزرو ${row.id} — ${prop.title}`,
      url: `/dashboard/bookings`, icon: "✅",
    });
  }

  return NextResponse.json({
    ok: true,
    booking: { ...row, paymentStatus: paymentMethod === "wallet" ? "paid" : "unpaid", amountDueNow, remainingAtProperty },
    paymentUrl: paymentMethod === "gateway" ? `/payment/success?bookingId=${row.id}` : null,
    requiresApproval,
  });
}
