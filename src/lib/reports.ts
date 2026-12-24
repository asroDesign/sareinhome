/**
 * Business reports of the admin and host dashboards. Every figure covers the
 * chosen period and is compared with the equally long period before it.
 * Bookings, inquiries and orders belong to the day they were created; money
 * never includes cancelled bookings.
 */
import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { dayKey, jalaliMonthKey, lastJalaliMonths } from "@/lib/series";

export const PERIODS = [
  { days: 30, label: "۳۰ روز" },
  { days: 90, label: "۹۰ روز" },
  { days: 365, label: "یک سال" },
] as const;
export const parsePeriod = (value?: string) => PERIODS.find((p) => String(p.days) === value)?.days ?? 30;

/** Two figures of one measure: this period and the one before. */
export type Pair = { now: number; before: number };

const rows = <T extends Record<string, unknown>>(query: SQL) => db.execute<T>(query).then((r) => r.rows);
const since = (days: number) => sql`now() - make_interval(days => ${days}::int)`;
/** A host's daily-rental listings, the same set the host panel lists. */
const hostListings = (hostId: number) => sql`(select id from properties where user_id = ${hostId} and category_id in (select id from categories where deal_type = 'daily'))`;
/** Limits a query to one host's listings; null means the whole platform. */
const ownBookings = (hostId: number | null, alias = "b") =>
  hostId === null ? sql`true` : sql`${sql.raw(alias)}.property_id in ${hostListings(hostId)}`;

/** Turns the "current / previous" row pair of a grouped query into Pairs. */
function pairs<K extends string>(data: ({ current: boolean } & Record<K, number>)[], keys: readonly K[]): Record<K, Pair> {
  const now = data.find((r) => r.current);
  const before = data.find((r) => !r.current);
  return Object.fromEntries(keys.map((k) => [k, { now: Number(now?.[k] ?? 0), before: Number(before?.[k] ?? 0) }])) as Record<K, Pair>;
}

const BOOKING_KEYS = ["count", "confirmed", "paid", "completed", "cancelled", "total", "commission", "hostShare", "nights", "guests", "leadDays"] as const;

export async function getBookingReport(days: number, hostId: number | null = null) {
  const data = await rows<{ current: boolean } & Record<(typeof BOOKING_KEYS)[number], number>>(sql`
    select b.created_at >= ${since(days)} as current,
           count(*)::int as count,
           count(*) filter (where status in ('confirmed', 'completed'))::int as confirmed,
           count(*) filter (where payment_status = 'paid' and status <> 'cancelled')::int as paid,
           count(*) filter (where status = 'completed')::int as completed,
           count(*) filter (where status = 'cancelled')::int as cancelled,
           coalesce(sum(total) filter (where status <> 'cancelled'), 0)::float8 as total,
           coalesce(sum(commission) filter (where status <> 'cancelled'), 0)::float8 as commission,
           coalesce(sum(host_share) filter (where status <> 'cancelled'), 0)::float8 as "hostShare",
           coalesce(sum(nights) filter (where status <> 'cancelled'), 0)::int as nights,
           coalesce(sum(guest_count) filter (where status <> 'cancelled'), 0)::int as guests,
           coalesce(avg(greatest(0, extract(epoch from check_in - b.created_at) / 86400)) filter (where status <> 'cancelled'), 0)::float8 as "leadDays"
    from bookings b
    where b.created_at >= ${since(days * 2)} and ${ownBookings(hostId)}
    group by 1`);
  return pairs(data, BOOKING_KEYS);
}
export type BookingReport = Awaited<ReturnType<typeof getBookingReport>>;

const INQUIRY_KEYS = ["count", "notified", "answered", "accepted"] as const;
export async function getInquiryReport(days: number) {
  const data = await rows<{ current: boolean } & Record<(typeof INQUIRY_KEYS)[number], number>>(sql`
    select i.created_at >= ${since(days)} as current,
           count(*)::int as count,
           count(*) filter (where i.notified_count > 0)::int as notified,
           count(*) filter (where r.offers > 0)::int as answered,
           count(*) filter (where r.accepted > 0)::int as accepted
    from inquiries i
    left join (select inquiry_id, count(*) as offers, count(*) filter (where status = 'accepted') as accepted from inquiry_responses group by 1) r on r.inquiry_id = i.id
    where i.created_at >= ${since(days * 2)}
    group by 1`);
  return pairs(data, INQUIRY_KEYS);
}

const GROWTH_KEYS = ["users", "listings", "orders", "paidOrders", "orderRevenue"] as const;
export async function getGrowthReport(days: number) {
  const data = await rows<{ current: boolean } & Record<(typeof GROWTH_KEYS)[number], number>>(sql`
    select created_at >= ${since(days)} as current,
           sum(users)::int as users, sum(listings)::int as listings, sum(orders)::int as orders,
           sum(paid)::int as "paidOrders", sum(revenue)::float8 as "orderRevenue"
    from (
      select created_at, 1 as users, 0 as listings, 0 as orders, 0 as paid, 0::bigint as revenue from users
      union all select created_at, 0, 1, 0, 0, 0 from properties
      union all select created_at, 0, 0, 1, (status = 'paid')::int, case when status = 'paid' then final_amount else 0 end from orders
    ) x
    where created_at >= ${since(days * 2)}
    group by 1`);
  return pairs(data, GROWTH_KEYS);
}

const DAY_EMPTY = { confirmed: 0, completed: 0, pending: 0, cancelled: 0, total: 0, commission: 0, hostShare: 0 };
type DayRow = { day: string } & typeof DAY_EMPTY;

/** Booking status and money: the last 12 Jalali months, and the last 14 days. */
export async function getBookingTrend(hostId: number | null = null) {
  const data = await rows<DayRow>(sql`
    select to_char(b.created_at::date, 'YYYY-MM-DD') as day,
           count(*) filter (where status = 'confirmed')::int as confirmed,
           count(*) filter (where status = 'completed')::int as completed,
           count(*) filter (where status = 'pending')::int as pending,
           count(*) filter (where status = 'cancelled')::int as cancelled,
           coalesce(sum(total) filter (where status <> 'cancelled'), 0)::float8 as total,
           coalesce(sum(commission) filter (where status <> 'cancelled'), 0)::float8 as commission,
           coalesce(sum(host_share) filter (where status <> 'cancelled'), 0)::float8 as "hostShare"
    from bookings b
    where b.created_at >= ${since(370)} and ${ownBookings(hostId)}
    group by 1`);
  const months = lastJalaliMonths(12).map((m) => ({ ...DAY_EMPTY, ...m }));
  const byMonth = new Map(months.map((m) => [m.key, m]));
  for (const row of data) {
    const month = byMonth.get(jalaliMonthKey(row.day));
    if (month) for (const k of Object.keys(DAY_EMPTY) as (keyof typeof DAY_EMPTY)[]) month[k] += row[k];
  }
  const byDay = new Map(data.map((r) => [r.day, r]));
  const weekday = new Intl.DateTimeFormat("fa-IR", { weekday: "narrow" });
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (13 - i));
    return { ...DAY_EMPTY, ...byDay.get(dayKey(date)), label: weekday.format(date) };
  });
  return { months, days };
}

/** Bookings per weekday (0 = Saturday) and four-hour slot, Tehran time. */
export async function getBookingHeatmap(days: number, hostId: number | null = null) {
  const data = await rows<{ weekday: number; slot: number; count: number }>(sql`
    select ((extract(dow from t)::int + 1) % 7) as weekday, (extract(hour from t)::int / 4) as slot, count(*)::int as count
    from (select b.created_at at time zone 'Asia/Tehran' as t from bookings b where b.created_at >= ${since(days)} and ${ownBookings(hostId)}) x
    group by 1, 2`);
  const grid = Array.from({ length: 7 }, () => Array<number>(6).fill(0));
  for (const r of data) grid[r.weekday][r.slot] = r.count;
  return grid;
}

export const getTopCities = (days: number, limit = 6) => rows<{ name: string; bookings: number; total: number }>(sql`
  select c.name, count(*)::int as bookings, sum(b.total)::float8 as total
  from bookings b join properties p on p.id = b.property_id join cities c on c.id = p.city_id
  where b.created_at >= ${since(days)} and b.status <> 'cancelled'
  group by c.id, c.name order by total desc limit ${limit}`);

export const getTopHosts = (days: number, limit = 6) => rows<{ id: number; name: string; listings: number; bookings: number; cancelled: number; total: number }>(sql`
  select u.id, u.name, count(distinct p.id)::int as listings,
         count(*) filter (where b.status <> 'cancelled')::int as bookings,
         count(*) filter (where b.status = 'cancelled')::int as cancelled,
         coalesce(sum(b.total) filter (where b.status <> 'cancelled'), 0)::float8 as total
  from bookings b join properties p on p.id = b.property_id join users u on u.id = p.user_id
  where b.created_at >= ${since(days)}
  group by u.id, u.name order by total desc limit ${limit}`);

export type ListingRow = { id: number; slug: string; title: string; cover: string | null; views: number; favorites: number; bookings: number; revenue: number; occupancy: number; rating: number | null };

/** Listings ranked by income; occupancy is the booked share of the next 30 nights. */
export const getListingReport = (days: number, hostId: number | null = null, limit = 8, order: "revenue" | "views" = "revenue") => rows<ListingRow>(sql`
  select p.id, p.slug, p.title, p.cover_image as cover, p.views, p.favorites_count as favorites,
         coalesce(b.bookings, 0)::int as bookings, coalesce(b.revenue, 0)::float8 as revenue,
         least(100, round(coalesce(o.nights, 0) / 30 * 100))::int as occupancy, r.rating
  from properties p
  left join (
    select property_id, count(*) as bookings, sum(${hostId === null ? sql`total` : sql`host_share`}) as revenue
    from bookings where created_at >= ${since(days)} and status <> 'cancelled' group by 1
  ) b on b.property_id = p.id
  left join (
    select property_id, sum(extract(epoch from least(check_out, now() + interval '30 days') - greatest(check_in, now())) / 86400)::numeric as nights
    from bookings where status in ('confirmed', 'completed') and check_out > now() and check_in < now() + interval '30 days' group by 1
  ) o on o.property_id = p.id
  left join (select property_id, avg(rating)::float8 as rating from reviews group by 1) r on r.property_id = p.id
  where ${hostId === null ? sql`p.status = 'published'` : sql`p.id in ${hostListings(hostId)}`}
  order by ${order === "views" ? sql`p.views desc` : sql`revenue desc, p.views desc`} limit ${limit}`);

export async function getRatingReport(hostId: number | null = null) {
  const data = await rows<{ rating: number; count: number }>(sql`
    select rating, count(*)::int as count from reviews
    where ${hostId === null ? sql`true` : sql`property_id in ${hostListings(hostId)}`}
    group by 1`);
  const stars = [5, 4, 3, 2, 1].map((star) => ({ star, count: data.find((r) => r.rating === star)?.count ?? 0 }));
  const count = stars.reduce((s, r) => s + r.count, 0);
  return { stars, count, average: count ? stars.reduce((s, r) => s + r.star * r.count, 0) / count : 0 };
}

export const getArrivals = (hostId: number | null = null, limit = 5) => rows<{ id: number; guest: string; title: string; checkIn: string; nights: number; guests: number }>(sql`
  select b.id, b.guest_name as guest, p.title, b.check_in as "checkIn", b.nights, b.guest_count as guests
  from bookings b join properties p on p.id = b.property_id
  where b.status = 'confirmed' and b.check_in >= date_trunc('day', now()) and ${ownBookings(hostId)}
  order by b.check_in limit ${limit}`);

/** What the platform holds and owes right now; independent of the period. */
export async function getMoneyPosition() {
  const [row] = await rows<{ walletBalance: number; pendingPayouts: number; pendingPayoutCount: number; paidPayouts: number; heldForHosts: number; refunds: number; awaitingPayment: number }>(sql`
    select
      (select coalesce(sum(wallet_balance), 0)::float8 from users) as "walletBalance",
      (select coalesce(sum(amount), 0)::float8 from host_payout_requests where status = 'pending') as "pendingPayouts",
      (select count(*)::int from host_payout_requests where status = 'pending') as "pendingPayoutCount",
      (select coalesce(sum(amount), 0)::float8 from host_payout_requests where status = 'paid') as "paidPayouts",
      (select coalesce(sum(host_share), 0)::float8 from bookings where payment_status = 'paid' and status <> 'cancelled' and funds_released_at is null) as "heldForHosts",
      (select coalesce(sum(refund_amount), 0)::float8 from bookings) as refunds,
      (select coalesce(sum(total), 0)::float8 from bookings where payment_status = 'unpaid' and status in ('pending', 'confirmed')) as "awaitingPayment"`);
  return row;
}

export async function getSupportReport(days: number) {
  const [row] = await rows<{ created: number; closed: number; open: number; closeHours: number | null; rating: number | null; sms: number; smsFailed: number; reports: number; expiring: number }>(sql`
    select t.*, s.*,
      (select count(*)::int from reports where created_at >= ${since(days)}) as reports,
      (select count(*)::int from properties where status = 'published' and expires_at between now() and now() + interval '7 days') as expiring
    from
      (select count(*) filter (where created_at >= ${since(days)})::int as created,
              count(*) filter (where created_at >= ${since(days)} and status = 'closed')::int as closed,
              count(*) filter (where status = 'open')::int as open,
              (avg(extract(epoch from closed_at - created_at) / 3600) filter (where closed_at >= ${since(days)}))::float8 as "closeHours",
              (avg(rating) filter (where created_at >= ${since(days)}))::float8 as rating
       from tickets) t,
      (select count(*)::int as sms, count(*) filter (where status = 'failed')::int as "smsFailed" from sms_logs where created_at >= ${since(days)}) s`);
  return row;
}

export const getPackageSales = (days: number) => rows<{ name: string; count: number; revenue: number }>(sql`
  select coalesce(k.name, 'بدون پکیج') as name, count(*)::int as count, sum(o.final_amount)::float8 as revenue
  from orders o left join packages k on k.id = o.package_id
  where o.status = 'paid' and o.created_at >= ${since(days)}
  group by 1 order by revenue desc limit 6`);

export const getUserRoles = () => rows<{ role: string; count: number }>(sql`select role, count(*)::int as count from users group by 1 order by 2 desc`);

export type RecentBooking = { id: number; guest: string; phone: string; title: string; host: string | null; total: number; status: string; paymentStatus: string; createdAt: string };
export const getRecentBookings = (limit = 7) => rows<RecentBooking>(sql`
  select b.id, b.guest_name as guest, b.guest_phone as phone, p.title, u.name as host, b.total::float8 as total, b.status, b.payment_status as "paymentStatus", b.created_at as "createdAt"
  from (select * from bookings order by created_at desc limit ${limit}) b
  join properties p on p.id = b.property_id left join users u on u.id = b.host_id
  order by b.created_at desc`);

/** How a host answers inquiries: offers sent, accepted, and the usual price. */
export async function getHostOffers(days: number, hostId: number | null) {
  const [row] = await rows<{ offers: number; accepted: number; avgPrice: number }>(sql`
    select count(*)::int as offers, count(*) filter (where status = 'accepted')::int as accepted, coalesce(avg(offer_price), 0)::float8 as "avgPrice"
    from inquiry_responses r where r.created_at >= ${since(days)} and ${ownBookings(hostId, "r")}`);
  return row;
}
