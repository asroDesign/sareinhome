/**
 * Booking and inquiry statistics behind the Sneat analytics cards. The
 * caller passes the scope (platform, one host's listings, one guest).
 * Money never includes cancelled bookings.
 */
import { and, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { bookings, inquiries } from "@/db/schema";
import { jalaliMonthKey, lastJalaliMonths } from "@/lib/series";

const MONTHS = 7;
const SINCE = sql`now() - interval '230 days'`;

type Month = { key: string; label: string; year: number };
export type BookingMonth = Month & { count: number; cancelled: number; total: number; commission: number; hostShare: number };
export type InquiryMonth = Month & { count: number; answered: number };

export type BookingStats = {
  count: number; pending: number; confirmed: number; completed: number; cancelled: number;
  total: number; commission: number; hostShare: number; nights: number; upcoming: number; ongoing: number;
  months: BookingMonth[];
};

export type InquiryStats = {
  count: number; open: number; expired: number; completed: number;
  answered: number; offers: number; notified: number; guests: number; avgOffer: number;
  months: InquiryMonth[];
};

/** Adds daily rows into the last seven Jalali months. */
function foldMonths<T extends Record<string, number>>(rows: (T & { day: string })[], empty: T): (Month & T)[] {
  const months = lastJalaliMonths(MONTHS).map((m) => ({ ...empty, ...m }) as Month & T);
  const byKey = new Map(months.map((m) => [m.key, m as Record<string, unknown>]));
  for (const row of rows) {
    const bucket = byKey.get(jalaliMonthKey(row.day));
    if (!bucket) continue;
    for (const k of Object.keys(empty)) bucket[k] = Number(bucket[k]) + Number(row[k]);
  }
  return months;
}

export async function getBookingStats(scope?: SQL): Promise<BookingStats> {
  const live = sql`${bookings.status} <> 'cancelled'`;
  const [[totals], days] = await Promise.all([
    db.select({
      count: sql<number>`count(*)::int`,
      pending: sql<number>`count(*) filter (where ${bookings.status} = 'pending')::int`,
      confirmed: sql<number>`count(*) filter (where ${bookings.status} = 'confirmed')::int`,
      completed: sql<number>`count(*) filter (where ${bookings.status} = 'completed')::int`,
      cancelled: sql<number>`count(*) filter (where ${bookings.status} = 'cancelled')::int`,
      total: sql<number>`coalesce(sum(${bookings.total}) filter (where ${live}), 0)::float8`,
      commission: sql<number>`coalesce(sum(${bookings.commission}) filter (where ${live}), 0)::float8`,
      hostShare: sql<number>`coalesce(sum(${bookings.hostShare}) filter (where ${live}), 0)::float8`,
      nights: sql<number>`coalesce(sum(${bookings.nights}) filter (where ${live}), 0)::int`,
      upcoming: sql<number>`count(*) filter (where ${bookings.status} = 'confirmed' and ${bookings.checkIn} > now())::int`,
      ongoing: sql<number>`count(*) filter (where ${bookings.status} = 'confirmed' and ${bookings.checkIn} <= now() and ${bookings.checkOut} >= now())::int`,
    }).from(bookings).where(scope),
    db.select({
      day: sql<string>`to_char(${bookings.createdAt}::date, 'YYYY-MM-DD')`,
      count: sql<number>`count(*)::int`,
      cancelled: sql<number>`count(*) filter (where ${bookings.status} = 'cancelled')::int`,
      total: sql<number>`coalesce(sum(${bookings.total}) filter (where ${live}), 0)::float8`,
      commission: sql<number>`coalesce(sum(${bookings.commission}) filter (where ${live}), 0)::float8`,
      hostShare: sql<number>`coalesce(sum(${bookings.hostShare}) filter (where ${live}), 0)::float8`,
    }).from(bookings).where(and(scope, sql`${bookings.createdAt} >= ${SINCE}`)).groupBy(sql`1`),
  ]);
  return { ...totals, months: foldMonths(days, { count: 0, cancelled: 0, total: 0, commission: 0, hostShare: 0 }) };
}

export async function getInquiryStats(scope?: SQL): Promise<InquiryStats> {
  const isOpen = sql`${inquiries.status} = 'open' and ${inquiries.expiresAt} > now()`;
  const hasOffer = sql`exists (select 1 from inquiry_responses r where r.inquiry_id = "inquiries"."id")`;
  const [[totals], [offers], days] = await Promise.all([
    db.select({
      count: sql<number>`count(*)::int`,
      open: sql<number>`count(*) filter (where ${isOpen})::int`,
      completed: sql<number>`count(*) filter (where ${inquiries.status} = 'completed')::int`,
      answered: sql<number>`count(*) filter (where ${hasOffer})::int`,
      notified: sql<number>`coalesce(sum(${inquiries.notifiedCount}), 0)::int`,
      guests: sql<number>`coalesce(sum(${inquiries.guests}), 0)::int`,
    }).from(inquiries).where(scope),
    db.select({
      offers: sql<number>`count(r.id)::int`,
      avgOffer: sql<number>`coalesce(avg(r.offer_price), 0)::float8`,
    }).from(inquiries).innerJoin(sql`inquiry_responses r`, sql`r.inquiry_id = ${inquiries.id}`).where(scope),
    db.select({
      day: sql<string>`to_char(${inquiries.createdAt}::date, 'YYYY-MM-DD')`,
      count: sql<number>`count(*)::int`,
      answered: sql<number>`count(*) filter (where ${hasOffer})::int`,
    }).from(inquiries).where(and(scope, sql`${inquiries.createdAt} >= ${SINCE}`)).groupBy(sql`1`),
  ]);
  return {
    ...totals, ...offers,
    expired: Math.max(0, totals.count - totals.open - totals.completed),
    months: foldMonths(days, { count: 0, answered: 0 }),
  };
}
