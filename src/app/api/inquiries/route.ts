import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { cities, inquiries, inquiryResponses, properties, users } from "@/db/schema";
import { getSessionUser, normalizePhone } from "@/lib/auth";
import { findAvailableInquiryMatches } from "@/lib/inquiry-matching";
import { sendTemplateSms } from "@/lib/sms";
import { notify } from "@/lib/notifications";
import { formatJalali } from "@/lib/jalali";
import { INQUIRY_WINDOW_MS, expireStaleInquiries, expireStaleResponses, getOrCreateInvite, inquiryRemainingMs, inviteShortUrl, isInquiryAccepting } from "@/lib/inquiry";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user?.isVerified) return NextResponse.json({ ok: false, error: "برای پیگیری، شماره موبایل را با کد یکبارمصرف تأیید کنید." }, { status: 401 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ ok: false, error: "کد پیگیری معتبر نیست." }, { status: 400 });
  await expireStaleInquiries();
  await expireStaleResponses();
  const [inquiry] = await db.select().from(inquiries).where(eq(inquiries.id, id)).limit(1);
  if (!inquiry || normalizePhone(inquiry.requesterPhone) !== normalizePhone(user.phone)) {
    return NextResponse.json({ ok: false, error: "استعلام پیدا نشد." }, { status: 404 });
  }
  const responses = await db.select({ resp: inquiryResponses, prop: properties })
    .from(inquiryResponses).leftJoin(properties, eq(inquiryResponses.propertyId, properties.id))
    .where(eq(inquiryResponses.inquiryId, inquiry.id)).orderBy(desc(inquiryResponses.createdAt));
  return NextResponse.json({
    ok: true,
    inquiry: {
      id: inquiry.id, status: inquiry.status, notifiedCount: inquiry.notifiedCount,
      expiresAt: inquiry.expiresAt, isOpen: isInquiryAccepting(inquiry), remainingMs: inquiryRemainingMs(inquiry),
    },
    responses,
  });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user?.isVerified) return NextResponse.json({ ok: false, error: "ابتدا شماره موبایل خود را با کد یکبارمصرف تأیید کنید." }, { status: 401 });
  const data = (await req.json().catch(() => null)) as {
    requesterName?: string; requesterPhone?: string; cityId?: number; checkIn?: string; checkOut?: string;
    guests?: number; budget?: number; needs?: string;
  } | null;
  const requesterName = String(data?.requesterName ?? "").trim().slice(0, 120);
  const requesterPhone = normalizePhone(String(data?.requesterPhone ?? ""));
  const cityId = Number(data?.cityId);
  const guests = Number(data?.guests ?? 1);
  if (requesterName.length < 2 || !/^09\d{9}$/.test(requesterPhone) || !Number.isSafeInteger(cityId) || cityId < 1 || !data?.checkIn || !data?.checkOut || !Number.isSafeInteger(guests) || guests < 1 || guests > 20) {
    return NextResponse.json({ ok: false, error: "اطلاعات استعلام را کامل و معتبر وارد کنید." }, { status: 400 });
  }
  if (requesterPhone !== normalizePhone(user.phone)) return NextResponse.json({ ok: false, error: "شماره استعلام باید همان شماره تأییدشده حساب شما باشد." }, { status: 403 });

  const checkIn = new Date(data.checkIn);
  const checkOut = new Date(data.checkOut);
  const nights = Math.round((checkOut.getTime() - checkIn.getTime()) / 86_400_000);
  if (!Number.isFinite(checkIn.getTime()) || !Number.isFinite(checkOut.getTime()) || checkIn < new Date(new Date().toDateString()) || nights < 1 || nights > 90) {
    return NextResponse.json({ ok: false, error: "تاریخ ورود و خروج را برای ۱ تا ۹۰ شب در آینده انتخاب کنید." }, { status: 400 });
  }
  const [city] = await db.select().from(cities).where(eq(cities.id, cityId)).limit(1);
  if (!city) return NextResponse.json({ ok: false, error: "شهر مقصد پیدا نشد." }, { status: 400 });

  const matches = await findAvailableInquiryMatches({ cityId, checkIn, checkOut, guests });
  const hostIds = [...new Set(matches.map((match) => match.hostId))];
  const now = new Date();
  const [inquiry] = await db.insert(inquiries).values({
    userId: user.id,
    requesterName, requesterPhone, cityId, checkIn, checkOut, guests,
    budget: Number(data.budget) > 0 ? Math.round(Number(data.budget)) : null,
    needs: String(data.needs ?? "").trim().slice(0, 1000) || null,
    status: "open",
    expiresAt: new Date(now.getTime() + INQUIRY_WINDOW_MS),
    notifiedCount: hostIds.length,
  }).returning();

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
  const results = await Promise.allSettled(hostIds.map(async (hostId) => {
    const [host] = await db.select().from(users).where(eq(users.id, hostId)).limit(1);
    if (!host) return { sms: false, notification: false };
    // Short, no-login link for the host to set a price and accept/reject.
    const invite = await getOrCreateInvite(inquiry.id, hostId);
    const shortUrl = invite ? inviteShortUrl(baseUrl, invite.token) : `${baseUrl}/host/inquiries/${inquiry.id}`;
    const [smsResult, notificationResult] = await Promise.allSettled([
      sendTemplateSms("inquiry_new_for_host", host.phone, {
        hostName: host.name, cityName: city.name,
        checkIn: formatJalali(checkIn), checkOut: formatJalali(checkOut), guests,
        inquiryUrl: shortUrl,
      }),
      notify({ userId: host.id, kind: "inquiry", title: "استعلام جدید اقامت روزانه",
        body: `برای ${city.name} از ${formatJalali(checkIn)} تا ${formatJalali(checkOut)}، درخواست ${guests} مهمان ثبت شده است.`,
        url: `/host/inquiries/${inquiry.id}`, icon: "Calendar1" }),
    ]);
    return {
      sms: smsResult.status === "fulfilled" && smsResult.value.ok && !smsResult.value.skipped,
      notification: notificationResult.status === "fulfilled",
    };
  }));
  const delivered = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);

  return NextResponse.json({
    ok: true, id: inquiry.id, notified: hostIds.length,
    expiresAt: inquiry.expiresAt, windowMinutes: 20,
    smsLogged: delivered.filter((result) => result.sms).length,
    notificationsCreated: delivered.filter((result) => result.notification).length,
    smsMode: process.env.SMS_IR_API_KEY || process.env.KAVENEGAR_API_KEY ? "provider" : "sandbox",
    availableListings: matches.length,
  }, { status: 201 });
}
