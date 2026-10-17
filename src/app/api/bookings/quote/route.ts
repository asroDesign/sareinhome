import { and, eq, gt, inArray, lt, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookingPricing, bookings, categories, hostProfiles, properties } from "@/db/schema";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const url = new URL(req.url);
  const propertyId = Number(url.searchParams.get("propertyId"));
  const checkIn = url.searchParams.get("checkIn") ?? "";
  const checkOut = url.searchParams.get("checkOut") ?? "";
  const parseDate = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value ? date : null;
  };
  const inDate = parseDate(checkIn); const outDate = parseDate(checkOut);
  if (!Number.isSafeInteger(propertyId) || propertyId <= 0 || !inDate || !outDate || outDate <= inDate) return NextResponse.json({ ok: false, error: "تاریخ ورود و خروج را انتخاب کنید." }, { status: 400 });
  const nights = Math.round((+outDate - +inDate) / 86400000);
  if (nights < 1 || nights > 90) return NextResponse.json({ ok: false, error: "مدت اقامت باید بین ۱ تا ۹۰ شب باشد." }, { status: 400 });
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  if (checkIn < today) return NextResponse.json({ ok: false, error: "تاریخ ورود گذشته است." }, { status: 400 });

  const [property] = await db.select({ p: properties, dealType: categories.dealType }).from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id)).where(eq(properties.id, propertyId)).limit(1);
  if (!property || property.p.status !== "published" || property.dealType !== "daily" || !property.p.dailyPrice) return NextResponse.json({ ok: false, error: "اقامتگاه فعال پیدا نشد." }, { status: 404 });
  const [hostProfile] = property.p.userId ? await db.select().from(hostProfiles).where(eq(hostProfiles.hostId, property.p.userId)).limit(1) : [];
  if (!hostProfile || hostProfile.identityStatus !== "verified" || hostProfile.activityBlocked) return NextResponse.json({ ok: false, error: "این اقامتگاه تا تکمیل تأیید میزبان امکان رزرو ندارد." }, { status: 409 });

  const dates = Array.from({ length: nights }, (_, i) => { const d = new Date(inDate); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10); });
  const pricing = await db.select().from(bookingPricing).where(and(eq(bookingPricing.propertyId, propertyId), inArray(bookingPricing.date, dates)));
  if (pricing.some((day) => day.isBlocked)) return NextResponse.json({ ok: false, error: "یک یا چند تاریخ انتخابی توسط میزبان بسته شده است." }, { status: 409 });
  const occupied = await db.select({ id: bookings.id }).from(bookings).where(and(
    eq(bookings.propertyId, propertyId),
    or(eq(bookings.status, "confirmed"), and(eq(bookings.status, "pending"), gt(bookings.createdAt, new Date(Date.now() - 15 * 60 * 1000)))),
    lt(bookings.checkIn, outDate), gt(bookings.checkOut, inDate),
  )).limit(1);
  if (occupied.length) return NextResponse.json({ ok: false, error: "این بازه در حال حاضر رزرو یا در انتظار پاسخ است." }, { status: 409 });
  const byDate = new Map(pricing.map((row) => [row.date, row]));
  const total = dates.reduce((sum, date) => sum + (byDate.get(date)?.price ?? property.p.dailyPrice!), 0);
  const commissionRate = hostProfile.commissionRate ?? property.p.bookingCommissionRate ?? 10;
  const commissionOnlyTotal = dates.reduce((sum, date) => sum + (byDate.get(date)?.commissionOnly ? (byDate.get(date)?.price ?? property.p.dailyPrice!) : 0), 0);
  const amountDueNow = total - Math.round(commissionOnlyTotal * (100 - commissionRate) / 100);
  return NextResponse.json({ ok: true, nights, total, amountDueNow, requiresApproval: pricing.some((day) => day.requiresApproval), averagePerNight: Math.round(total / nights), dates: dates.map((date) => ({ date, price: byDate.get(date)?.price ?? property.p.dailyPrice! })) }, { headers: { "Cache-Control": "no-store" } });
}
