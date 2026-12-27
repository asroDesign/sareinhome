// "Today" board for the agent: what needs attention now, in priority order.
import { and, asc, eq, gte, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { crmActivities, crmContacts, properties, propertyViewings, users } from "@/db/schema";
import { STALE_CONTACT_DAYS } from "@/lib/crm-constants";
import { tehranDayStart } from "@/lib/viewings";

export type BoardItem = {
  key: string;
  priority: number; // 0 overdue · 1 due today · 2 viewing today · 3 no contact for a while
  contactId: number | null;
  name: string;
  phone: string | null;
  reason: string;
  activityId: number | null;
  href: string;
};

const ACTIVE_CATEGORIES = ["new", "visited", "interested", "negotiating"];

export async function getTodayBoard(ownerId: number, now: Date): Promise<BoardItem[]> {
  const todayStart = tehranDayStart(now, 0);
  const tomorrowStart = tehranDayStart(now, 1);
  const staleBefore = new Date(now.getTime() - STALE_CONTACT_DAYS * 86_400_000);

  const [tasks, nextActions, viewings, stale] = await Promise.all([
    db.select({ id: crmActivities.id, contactId: crmActivities.contactId, body: crmActivities.body, dueAt: crmActivities.dueAt, kind: crmActivities.kind, name: crmContacts.name, phone: crmContacts.phone })
      .from(crmActivities)
      .innerJoin(crmContacts, eq(crmActivities.contactId, crmContacts.id))
      .where(and(eq(crmActivities.ownerId, ownerId), eq(crmActivities.done, false), isNotNull(crmActivities.dueAt), lt(crmActivities.dueAt, tomorrowStart)))
      .orderBy(asc(crmActivities.dueAt))
      .limit(30),
    db.select({ id: crmContacts.id, name: crmContacts.name, phone: crmContacts.phone, nextAction: crmContacts.nextAction, at: crmContacts.nextActionAt })
      .from(crmContacts)
      .where(and(eq(crmContacts.ownerId, ownerId), isNotNull(crmContacts.nextActionAt), lt(crmContacts.nextActionAt, tomorrowStart), inArray(crmContacts.category, ACTIVE_CATEGORIES)))
      .orderBy(asc(crmContacts.nextActionAt))
      .limit(30),
    db.select({ id: propertyViewings.id, scheduledAt: propertyViewings.scheduledAt, title: properties.title, requester: users.name, phone: users.phone })
      .from(propertyViewings)
      .innerJoin(properties, eq(propertyViewings.propertyId, properties.id))
      .innerJoin(users, eq(propertyViewings.requesterId, users.id))
      .where(and(eq(propertyViewings.ownerId, ownerId), inArray(propertyViewings.status, ["requested", "confirmed"]), gte(propertyViewings.scheduledAt, todayStart), lt(propertyViewings.scheduledAt, tomorrowStart)))
      .orderBy(asc(propertyViewings.scheduledAt))
      .limit(20),
    db.select({ id: crmContacts.id, name: crmContacts.name, phone: crmContacts.phone, createdAt: crmContacts.createdAt, lastContactedAt: crmContacts.lastContactedAt, category: crmContacts.category })
      .from(crmContacts)
      .where(and(eq(crmContacts.ownerId, ownerId), inArray(crmContacts.category, ACTIVE_CATEGORIES), sql`coalesce(${crmContacts.lastContactedAt}, ${crmContacts.createdAt}) < ${staleBefore}`))
      .orderBy(asc(sql`coalesce(${crmContacts.lastContactedAt}, ${crmContacts.createdAt})`))
      .limit(15),
  ]);

  const items: BoardItem[] = [];
  for (const t of tasks) {
    const overdue = t.dueAt !== null && t.dueAt < now;
    items.push({
      key: `a-${t.id}`, priority: overdue ? 0 : 1, contactId: t.contactId, name: t.name, phone: t.phone,
      reason: `${overdue ? "عقب‌افتاده" : "امروز"}: ${t.body.slice(0, 90)}`, activityId: t.id, href: `/dashboard/crm/${t.contactId}`,
    });
  }
  for (const n of nextActions) {
    items.push({
      key: `n-${n.id}`, priority: n.at && n.at < now ? 0 : 1, contactId: n.id, name: n.name, phone: n.phone,
      reason: `پیگیری: ${n.nextAction ?? "تماس"}`, activityId: null, href: `/dashboard/crm/${n.id}`,
    });
  }
  for (const v of viewings) {
    const time = new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" }).format(v.scheduledAt);
    items.push({
      key: `v-${v.id}`, priority: 2, contactId: null, name: v.requester, phone: v.phone,
      reason: `بازدید «${v.title}» ساعت ${time}`, activityId: null, href: "/dashboard/viewings",
    });
  }
  for (const s of stale) {
    const last = s.lastContactedAt ?? s.createdAt;
    const days = Math.floor((now.getTime() - new Date(last).getTime()) / 86_400_000);
    items.push({
      key: `s-${s.id}`, priority: 3, contactId: s.id, name: s.name, phone: s.phone,
      reason: s.lastContactedAt ? `${days} روز از آخرین تماس گذشته` : `${days} روز است که تماس نگرفته‌اید`,
      activityId: null, href: `/dashboard/crm/${s.id}`,
    });
  }

  // One line per client for follow-up reasons; tasks and viewings stay separate.
  const seen = new Set<number>();
  const out: BoardItem[] = [];
  for (const it of items.sort((a, b) => a.priority - b.priority)) {
    if (it.activityId === null && it.contactId !== null) {
      if (seen.has(it.contactId)) continue;
      seen.add(it.contactId);
    }
    out.push(it);
  }
  return out.slice(0, 25);
}
