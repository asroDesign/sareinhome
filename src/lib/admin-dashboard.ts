/**
 * Data for the admin home dashboard. Daily buckets are read once and folded
 * into Jalali months in JS, so every chart shares the same numbers.
 */
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { dayKey, jalaliMonthKey, lastJalaliMonths } from "@/lib/series";
import { gregorianToJalali, JALALI_MONTHS } from "@/lib/jalali";

export type DashboardTotals = {
  users: number; agencies: number; properties: number; published: number; pending: number;
  archived: number; rejected: number; reports: number; chats: number; tickets: number; openTickets: number;
  orders: number; paidOrders: number; orderRevenue: number;
  bookings: number; bookingsPending: number; bookingsConfirmed: number; bookingsCompleted: number; bookingsCancelled: number;
  bookingRevenue: number; commission: number; hostShare: number;
  inquiries: number; inquiriesOpen: number; inquiriesAnswered: number; offers: number;
  hostRequests: number; sms: number;
};

type DayRow = {
  day: string; bookings: number; bookingTotal: number; hostShare: number; commission: number;
  orders: number; orderTotal: number; inquiries: number; users: number; properties: number;
};

export type MonthRow = Omit<DayRow, "day"> & { key: string; label: string; year: number };

const EMPTY = { bookings: 0, bookingTotal: 0, hostShare: 0, commission: 0, orders: 0, orderTotal: 0, inquiries: 0, users: 0, properties: 0 };
const NUMERIC = Object.keys(EMPTY) as (keyof typeof EMPTY)[];

/** Money counts every booking that was not cancelled, and paid orders. */
export async function getDashboardTotals(): Promise<DashboardTotals> {
  const [row] = await db.execute<DashboardTotals>(sql`
    select
      (select count(*)::int from users) as users,
      (select count(*)::int from agencies) as agencies,
      (select count(*)::int from properties) as properties,
      (select count(*)::int from properties where status = 'published') as published,
      (select count(*)::int from properties where status = 'pending') as pending,
      (select count(*)::int from properties where status = 'archived') as archived,
      (select count(*)::int from properties where status = 'rejected') as rejected,
      (select count(*)::int from reports) as reports,
      (select count(*)::int from chat_conversations) as chats,
      (select count(*)::int from tickets) as tickets,
      (select count(*)::int from tickets where status = 'open') as "openTickets",
      (select count(*)::int from orders) as orders,
      (select count(*)::int from orders where status = 'paid') as "paidOrders",
      (select coalesce(sum(final_amount), 0)::float8 from orders where status = 'paid') as "orderRevenue",
      b.*, i.*,
      (select count(distinct inquiry_id)::int from inquiry_responses) as "inquiriesAnswered",
      (select count(*)::int from inquiry_responses) as offers,
      (select count(*)::int from host_requests where status = 'pending') as "hostRequests",
      (select count(*)::int from sms_logs) as sms
    from
      (select count(*)::int as bookings,
              count(*) filter (where status = 'pending')::int as "bookingsPending",
              count(*) filter (where status = 'confirmed')::int as "bookingsConfirmed",
              count(*) filter (where status = 'completed')::int as "bookingsCompleted",
              count(*) filter (where status = 'cancelled')::int as "bookingsCancelled",
              coalesce(sum(total) filter (where status <> 'cancelled'), 0)::float8 as "bookingRevenue",
              coalesce(sum(commission) filter (where status <> 'cancelled'), 0)::float8 as commission,
              coalesce(sum(host_share) filter (where status <> 'cancelled'), 0)::float8 as "hostShare"
       from bookings) b,
      (select count(*)::int as inquiries,
              count(*) filter (where status = 'open' and expires_at > now())::int as "inquiriesOpen"
       from inquiries) i
  `).then((r) => r.rows);
  return row;
}

async function getDailyRows(): Promise<DayRow[]> {
  // Two Jalali years at most: enough for "this year vs last year".
  const since = sql`now() - interval '740 days'`;
  return db.execute<DayRow>(sql`
    select to_char(day, 'YYYY-MM-DD') as day,
           sum(bookings)::int as bookings, sum(booking_total)::float8 as "bookingTotal",
           sum(host_share)::float8 as "hostShare", sum(commission)::float8 as commission,
           sum(orders)::int as orders, sum(order_total)::float8 as "orderTotal",
           sum(inquiries)::int as inquiries, sum(users)::int as users, sum(properties)::int as properties
    from (
      select created_at::date as day, 1 as bookings,
             case when status <> 'cancelled' then total else 0 end as booking_total,
             case when status <> 'cancelled' then host_share else 0 end as host_share,
             case when status <> 'cancelled' then commission else 0 end as commission,
             0 as orders, 0::bigint as order_total, 0 as inquiries, 0 as users, 0 as properties
      from bookings where created_at >= ${since}
      union all
      select created_at::date, 0, 0, 0, 0, 1, case when status = 'paid' then final_amount else 0 end, 0, 0, 0
      from orders where created_at >= ${since}
      union all
      select created_at::date, 0, 0, 0, 0, 0, 0, 1, 0, 0 from inquiries where created_at >= ${since}
      union all
      select created_at::date, 0, 0, 0, 0, 0, 0, 0, 1, 0 from users where created_at >= ${since}
      union all
      select created_at::date, 0, 0, 0, 0, 0, 0, 0, 0, 1 from properties where created_at >= ${since}
    ) x group by day
  `).then((r) => r.rows);
}

export async function getDashboardSeries() {
  const rows = await getDailyRows();
  const now = new Date();
  const today = gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());

  const months: MonthRow[] = lastJalaliMonths(12, now).map((m) => ({ ...EMPTY, ...m }));
  const byMonth = new Map(months.map((m) => [m.key, m]));
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const yearRevenue = new Map<number, number>();

  for (const r of rows) {
    const key = jalaliMonthKey(r.day);
    const jy = Number(key.split("-")[0]);
    const bucket = byMonth.get(key);
    if (bucket) for (const k of NUMERIC) bucket[k] += r[k];
    yearRevenue.set(jy, (yearRevenue.get(jy) ?? 0) + r.commission + r.orderTotal);
  }

  const days = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(now);
    date.setDate(now.getDate() - (13 - i));
    const j = gregorianToJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
    return { ...EMPTY, ...byDay.get(dayKey(date)), label: `${j.jd} ${JALALI_MONTHS[j.jm - 1]}` };
  });

  return { months, days, year: today.jy, revenueThisYear: yearRevenue.get(today.jy) ?? 0, revenueLastYear: yearRevenue.get(today.jy - 1) ?? 0 };
}
