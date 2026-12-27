// Server-side aggregates for the CRM overview. Every number is scoped to one agent (ownerId).
import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { crmActivities, crmContacts, properties, propertyViewings, users } from "@/db/schema";
import { CRM_CATEGORIES } from "@/lib/crm-constants";
import { tehranDayStart } from "@/lib/viewings";

export const SOURCE_LABEL: Record<string, string> = {
  manual: "ثبت دستی",
  visitor: "بازدیدکننده",
  favorite: "ذخیره در علاقه‌مندی",
  viewing: "درخواست بازدید",
};

const MONTHS_FA = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

/** Last 12 Tehran calendar months, oldest first, as "YYYY-MM" keys with Persian labels. */
function lastTwelveMonths(now: Date) {
  const local = new Date(now.getTime() + 210 * 60_000);
  const out: { key: string; label: string }[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    out.push({ key, label: MONTHS_FA[d.getUTCMonth()] ?? key });
  }
  return out;
}

export async function getCrmOverview(ownerId: number, now: Date) {
  const todayStart = tehranDayStart(now, 0);
  const tomorrowStart = tehranDayStart(now, 1);
  const weekEnd = tehranDayStart(now, 8);
  const monthAgo = new Date(now.getTime() - 30 * 86_400_000);
  const yearStart = tehranDayStart(now, -365);

  const [totals, activityTotals, monthly, byCategory, bySource, topProps, viewingsNext, agenda, recent, pendingViewings] = await Promise.all([
    db.execute<{ total: number; new30: number; won: number; negotiating: number; lost: number }>(sql`
      select count(*)::int as total,
        count(*) filter (where created_at >= ${monthAgo})::int as new30,
        count(*) filter (where category = 'won')::int as won,
        count(*) filter (where category = 'negotiating')::int as negotiating,
        count(*) filter (where category = 'lost')::int as lost
      from crm_contacts where owner_id = ${ownerId}`),
    db.execute<{ open: number; overdue: number; today: number; week: number }>(sql`
      select count(*) filter (where done = false)::int as open,
        count(*) filter (where done = false and due_at < ${now})::int as overdue,
        count(*) filter (where done = false and due_at >= ${todayStart} and due_at < ${tomorrowStart})::int as today,
        count(*) filter (where done = false and due_at >= ${tomorrowStart} and due_at < ${weekEnd})::int as week
      from crm_activities where owner_id = ${ownerId}`),
    db.execute<{ m: string; n: number; won: number }>(sql`
      select to_char(date_trunc('month', created_at at time zone 'Asia/Tehran'), 'YYYY-MM') as m,
        count(*)::int as n, count(*) filter (where category = 'won')::int as won
      from crm_contacts where owner_id = ${ownerId} and created_at >= ${yearStart}
      group by 1`),
    db.execute<{ category: string; n: number }>(sql`
      select category, count(*)::int as n from crm_contacts where owner_id = ${ownerId} group by category`),
    db.execute<{ source: string; n: number }>(sql`
      select source, count(*)::int as n from crm_contacts where owner_id = ${ownerId} group by source`),
    db.execute<{ id: number; title: string; slug: string; n: number }>(sql`
      select p.id, p.title, p.slug, count(*)::int as n
      from crm_contact_properties cp
      join crm_contacts c on c.id = cp.contact_id
      join properties p on p.id = cp.property_id
      where c.owner_id = ${ownerId}
      group by p.id, p.title, p.slug
      order by n desc, p.id desc
      limit 5`),
    db.select({
      id: propertyViewings.id, status: propertyViewings.status, scheduledAt: propertyViewings.scheduledAt,
      title: properties.title, requesterName: users.name, requesterPhone: users.phone,
    })
      .from(propertyViewings)
      .innerJoin(properties, eq(propertyViewings.propertyId, properties.id))
      .innerJoin(users, eq(propertyViewings.requesterId, users.id))
      .where(and(eq(propertyViewings.ownerId, ownerId), inArray(propertyViewings.status, ["requested", "confirmed", "reschedule_proposed"]), gte(propertyViewings.scheduledAt, now)))
      .orderBy(asc(propertyViewings.scheduledAt))
      .limit(6),
    db.select({ id: crmActivities.id, contactId: crmActivities.contactId, kind: crmActivities.kind, body: crmActivities.body, dueAt: crmActivities.dueAt, name: crmContacts.name })
      .from(crmActivities)
      .innerJoin(crmContacts, eq(crmActivities.contactId, crmContacts.id))
      .where(and(eq(crmActivities.ownerId, ownerId), eq(crmActivities.done, false), lt(crmActivities.dueAt, weekEnd)))
      .orderBy(asc(crmActivities.dueAt))
      .limit(8),
    db.select({ id: crmActivities.id, contactId: crmActivities.contactId, kind: crmActivities.kind, body: crmActivities.body, createdAt: crmActivities.createdAt, name: crmContacts.name })
      .from(crmActivities)
      .innerJoin(crmContacts, eq(crmActivities.contactId, crmContacts.id))
      .where(eq(crmActivities.ownerId, ownerId))
      .orderBy(desc(crmActivities.createdAt))
      .limit(8),
    db.select({ n: sql<number>`count(*)::int` }).from(propertyViewings)
      .where(and(eq(propertyViewings.ownerId, ownerId), eq(propertyViewings.status, "requested"))),
  ]);

  const t = totals.rows[0] ?? { total: 0, new30: 0, won: 0, negotiating: 0, lost: 0 };
  const a = activityTotals.rows[0] ?? { open: 0, overdue: 0, today: 0, week: 0 };
  const catCount = new Map(byCategory.rows.map((r) => [r.category, r.n]));
  const monthMap = new Map(monthly.rows.map((r) => [r.m, r]));
  const months = lastTwelveMonths(now).map((m) => {
    const row = monthMap.get(m.key);
    return { label: m.label, up: row?.n ?? 0, down: row?.won ?? 0 };
  });

  return {
    totals: t,
    conversion: t.total > 0 ? Math.round((t.won / t.total) * 100) : 0,
    activity: a,
    pendingViewings: pendingViewings[0]?.n ?? 0,
    months,
    pipeline: CRM_CATEGORIES.map((c) => ({ key: c.key, label: c.label, tone: c.tone, n: catCount.get(c.key) ?? 0 })),
    sources: bySource.rows.map((r) => ({ name: SOURCE_LABEL[r.source] ?? r.source, value: r.n })),
    topProperties: topProps.rows,
    viewings: viewingsNext,
    agenda,
    recent,
  };
}
