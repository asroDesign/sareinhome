import { NextResponse } from "next/server";
import { and, eq, gt, inArray, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookingPricing, bookings, categories, hostProfiles, inquiries, inquiryResponses, properties, users } from "@/db/schema";
import { expireStaleResponses, isResponseBookable } from "@/lib/inquiry";
import { getSessionUser, normalizePhone } from "@/lib/auth";
import { sendTemplateSms } from "@/lib/sms";
import { notify } from "@/lib/notifications";
import { formatJalali } from "@/lib/jalali";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";
const PENDING_HOLD_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user || !user.isVerified) {
    return NextResponse.json({ ok: false, error: "برای رزرو، ابتدا شماره موبایل خود را با کد یکبارمصرف تأیید کنید." }, { status: 401 });
  }

  const data = (await req.json().catch(() => null)) as {
    propertyId?: number; guestName?: string; guestPhone?: string;
    checkIn?: string; checkOut?: string; guestCount?: number; carCount?: number;
    inquiryResponseId?: number;
  } | null;
  const guestPhone = normalizePhone(String(data?.guestPhone ?? ""));
  const guestName = String(data?.guestName ?? "").trim().slice(0, 120);
  if (!data?.propertyId || !data.checkIn || !data.checkOut || guestName.length < 2 || !/^09\d{9}$/.test(guestPhone)) {
    return NextResponse.json({ ok: false, error: "اطلاعات رزرو معتبر نیست." }, { status: 400 });
  }
  if (normalizePhone(user.phone) !== guestPhone) {
    return NextResponse.json({ ok: false, error: "شماره رزرو باید همان شماره تأییدشده حساب شما باشد." }, { status: 403 });
  }

  const [result] = await db.select({ property: properties, dealType: categories.dealType })
    .from(properties).innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(eq(properties.id, data.propertyId)).limit(1);
  if (!result || result.property.status !== "published") return NextResponse.json({ ok: false, error: "ملک فعال پیدا نشد." }, { status: 404 });
  const prop = result.property;
  if (result.dealType !== "daily" || !prop.dailyPrice || prop.dailyPrice <= 0) {
    return NextResponse.json({ ok: false, error: "این ملک برای رزرو روزانه نیست." }, { status: 400 });
  }
  const [hostProfile] = prop.userId ? await db.select().from(hostProfiles).where(eq(hostProfiles.hostId, prop.userId)).limit(1) : [];
  if (!hostProfile || hostProfile.identityStatus !== "verified" || hostProfile.activityBlocked) {
    return NextResponse.json({ ok: false, error: "این اقامتگاه تا تکمیل احراز هویت میزبان امکان رزرو ندارد." }, { status: 409 });
  }
  if (prop.maxGuests && Number(data.guestCount ?? 1) > prop.maxGuests) {
    return NextResponse.json({ ok: false, error: `حداکثر ظرفیت این اقامتگاه ${prop.maxGuests} نفر است.` }, { status: 400 });
  }
  if (prop.maxCars && Number(data.carCount ?? 0) > prop.maxCars) {
    return NextResponse.json({ ok: false, error: `حداکثر ظرفیت پارکینگ ${prop.maxCars} خودرو است.` }, { status: 400 });
  }

  const inD = new Date(data.checkIn);
  const outD = new Date(data.checkOut);
  const validDate = (value: string, parsed: Date) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value;
  const todayTehran = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  if (!validDate(data.checkIn, inD) || !validDate(data.checkOut, outD) || !(outD > inD) || data.checkIn < todayTehran) {
    return NextResponse.json({ ok: false, error: "تاریخ ورود و خروج معتبر انتخاب کنید." }, { status: 400 });
  }
  const nights = Math.round((+outD - +inD) / 86400000);
  if (nights < 1 || nights > 90) return NextResponse.json({ ok: false, error: "مدت اقامت باید بین ۱ تا ۹۰ شب باشد." }, { status: 400 });

  const dates = Array.from({ length: nights }, (_, i) => {
    const date = new Date(inD); date.setUTCDate(date.getUTCDate() + i); return date.toISOString().slice(0, 10);
  });
  const calendar = await db.select().from(bookingPricing).where(and(eq(bookingPricing.propertyId, prop.id), inArray(bookingPricing.date, dates)));
  if (calendar.some((day) => day.isBlocked)) return NextResponse.json({ ok: false, error: "یک یا چند روز انتخابی توسط میزبان مسدود است." }, { status: 409 });
  const byDate = new Map(calendar.map((day) => [day.date, day]));

  // Booking through a host inquiry offer: only while the host-set validity
  // window is open, for the exact dates/guests of the inquiry, at offer price.
  let offer: typeof inquiryResponses.$inferSelect | null = null;
  if (typeof data.inquiryResponseId === "number" && Number.isSafeInteger(data.inquiryResponseId)) {
    await expireStaleResponses();
    const [response] = await db.select().from(inquiryResponses).where(eq(inquiryResponses.id, data.inquiryResponseId)).limit(1);
    const [inq] = response ? await db.select().from(inquiries).where(eq(inquiries.id, response.inquiryId)).limit(1) : [];
    if (!response || response.propertyId !== prop.id || !inq || normalizePhone(inq.requesterPhone) !== normalizePhone(user.phone)) {
      return NextResponse.json({ ok: false, error: "پیشنهاد میزبان برای این رزرو معتبر نیست." }, { status: 404 });
    }
    if (!isResponseBookable(response)) {
      return NextResponse.json({ ok: false, error: "مهلت استفاده از پیشنهاد میزبان پایان یافته است؛ لطفاً استعلام جدید ثبت کنید." }, { status: 410 });
    }
    if (inq.checkIn.toISOString().slice(0, 10) !== data.checkIn || inq.checkOut.toISOString().slice(0, 10) !== data.checkOut ||
        Number(data.guestCount ?? 1) > inq.guests) {
      return NextResponse.json({ ok: false, error: "پیشنهاد میزبان فقط برای تاریخ و ظرفیت استعلام معتبر است." }, { status: 409 });
    }
    offer = response;
  }

  const total = offer ? offer.offerPrice * nights : dates.reduce((sum, date) => sum + (byDate.get(date)?.price ?? prop.dailyPrice!), 0);

  const now = new Date();
  const conflicts = await db.select({ id: bookings.id }).from(bookings).where(and(
    eq(bookings.propertyId, prop.id),
    or(eq(bookings.status, "confirmed"), and(eq(bookings.status, "pending"), gt(bookings.createdAt, new Date(+now - PENDING_HOLD_MS)))),
    lt(bookings.checkIn, outD), gt(bookings.checkOut, inD),
  )).limit(1);
  if (conflicts.length) return NextResponse.json({ ok: false, error: "این تاریخ‌ها رزرو شده یا در انتظار پاسخ میزبان است." }, { status: 409 });

  const commissionRate = hostProfile.commissionRate ?? prop.bookingCommissionRate ?? 10;
  const commission = Math.round(total * commissionRate / 100);
  const hostShare = total - commission;
  // A host offer is itself the host's approval for those dates.
  const requiresApproval = offer ? false : calendar.some((day) => day.requiresApproval);
  const commissionOnlyTotal = offer ? 0 : dates.reduce((sum, date) => sum + (byDate.get(date)?.commissionOnly ? byDate.get(date)!.price : 0), 0);
  const remainingAtProperty = Math.round(commissionOnlyTotal * (100 - commissionRate) / 100);
  const amountDueNow = total - remainingAtProperty;

  const [booking] = await db.insert(bookings).values({
    propertyId: prop.id, hostId: prop.userId, guestName, guestPhone,
    checkIn: inD, checkOut: outD, guestCount: Math.max(1, Number(data.guestCount ?? 1)),
    carCount: Math.max(0, Number(data.carCount ?? 0)), nights, pricePerNight: offer ? offer.offerPrice : prop.dailyPrice,
    total, commissionRate, commission, hostShare, status: requiresApproval ? "pending" : "confirmed",
    paymentStatus: "unpaid", paymentMethod: "gateway", amountDueNow, remainingAtProperty,
  }).returning();

  if (offer) {
    await db.update(inquiryResponses).set({ status: "accepted" }).where(eq(inquiryResponses.id, offer.id));
  }

  if (prop.userId) {
    const [host] = await db.select().from(users).where(eq(users.id, prop.userId)).limit(1);
    if (host) {
      await notify({ userId: host.id, kind: "booking_new", title: "درخواست رزرو جدید", body: `${guestName} برای ${nights} شب در ${prop.title} درخواست رزرو داده است.`, url: "/host/bookings", icon: "/icon-192.png" });
      await sendTemplateSms("booking_new_for_host", host.phone, {
        hostName: host.name, guestName, checkIn: formatJalali(inD), checkOut: formatJalali(outD), nights, propertyTitle: prop.title,
      }).catch(() => null);
    }
  }

  if (!requiresApproval) {
    await sendTemplateSms("booking_confirmed_for_guest", guestPhone, {
      guestName, bookingId: booking.id, propertyTitle: prop.title,
      checkIn: formatJalali(inD), checkOut: formatJalali(outD), total: total.toLocaleString("en-US"),
    }).catch(() => null);
  }

  return NextResponse.json({
    ok: true,
    booking: { id: booking.id, status: booking.status, total, amountDueNow, remainingAtProperty },
    requiresApproval,
    holdSeconds: Math.floor(PENDING_HOLD_MS / 1000),
  }, { status: 201 });
}

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user || !user.isVerified) return NextResponse.json({ ok: false, error: "احراز هویت لازم است." }, { status: 401 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ ok: false, error: "کد رزرو نامعتبر است." }, { status: 400 });
  const [booking] = await db.select().from(bookings).where(and(eq(bookings.id, id), eq(bookings.guestPhone, user.phone))).limit(1);
  if (!booking) return NextResponse.json({ ok: false, error: "رزرو پیدا نشد." }, { status: 404 });
  if (booking.status === "pending" && +booking.createdAt < Date.now() - PENDING_HOLD_MS) {
    await db.update(bookings).set({ status: "cancelled" }).where(and(eq(bookings.id, id), eq(bookings.status, "pending")));
    return NextResponse.json({ ok: true, status: "expired", bookingId: id });
  }
  return NextResponse.json({ ok: true, status: booking.status, paymentStatus: booking.paymentStatus, bookingId: id });
}
