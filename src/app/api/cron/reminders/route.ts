import { NextResponse } from "next/server";
import { and, eq, gt, lte, inArray } from "drizzle-orm";
import { db } from "@/db";
import { crmActivities, crmContacts, properties, propertyViewings, users } from "@/db/schema";
import { alertUser } from "@/lib/alerts";
import { ALARM_KINDS } from "@/lib/crm";
import { REMINDER_MAX_LATE_HOURS, VIEWING_REMINDER_LEAD_MINUTES, formatTehran } from "@/lib/viewings";

export const dynamic = "force-dynamic";

const DAY_LEAD_MINUTES = 24 * 60;
const VIEWING_STAGES = [
  { flag: "day" as const, leadMinutes: DAY_LEAD_MINUTES, kind: "viewing_reminder_day", key: "viewing_reminder_day", title: "یادآوری بازدید فردا" },
  { flag: "hour" as const, leadMinutes: VIEWING_REMINDER_LEAD_MINUTES, kind: "viewing_reminder", key: "viewing_reminder", title: "یادآوری قرار بازدید" },
];

/**
 * Sends due reminders. Call every few minutes from a scheduler:
 *   GET /api/cron/reminders   with header  Authorization: Bearer $CRON_SECRET
 * Each reminder is claimed with a conditional update before sending, so
 * overlapping runs never send the same SMS twice.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false, error: "CRON_SECRET تنظیم نشده است." }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 401 });

  const now = new Date();
  const horizon = new Date(now.getTime() + VIEWING_REMINDER_LEAD_MINUTES * 60_000);
  const earliest = new Date(now.getTime() - REMINDER_MAX_LATE_HOURS * 3_600_000);
  let viewings = 0;
  let alarms = 0;

  // 1) Visit reminders, both sides: one day before and one hour before. Each stage has its own flag.
  for (const stage of VIEWING_STAGES) {
    const due = await db
      .select()
      .from(propertyViewings)
      .where(and(eq(propertyViewings.status, "confirmed"), eq(stage.flag === "day" ? propertyViewings.reminderDaySent : propertyViewings.reminderSent, false), lte(propertyViewings.scheduledAt, new Date(now.getTime() + stage.leadMinutes * 60_000)), gt(propertyViewings.scheduledAt, earliest)));
    for (const v of due) {
      const claimed = await db
        .update(propertyViewings)
        .set(stage.flag === "day" ? { reminderDaySent: true } : { reminderSent: true })
        .where(and(eq(propertyViewings.id, v.id), eq(stage.flag === "day" ? propertyViewings.reminderDaySent : propertyViewings.reminderSent, false)))
        .returning({ id: propertyViewings.id });
      if (claimed.length === 0) continue;
      // Too close for a day-before reminder: the hour reminder covers it, so do not send a second one.
      if (stage.flag === "day" && v.scheduledAt.getTime() <= now.getTime() + VIEWING_REMINDER_LEAD_MINUTES * 60_000) continue;
      const [prop] = await db.select({ title: properties.title }).from(properties).where(eq(properties.id, v.propertyId)).limit(1);
      const people = await db.select({ id: users.id, phone: users.phone, name: users.name }).from(users).where(inArray(users.id, [v.requesterId, v.ownerId]));
      const when = formatTehran(v.scheduledAt);
      for (const person of people) {
        await alertUser({
          userId: person.id,
          phone: person.phone,
          kind: stage.kind,
          title: stage.title,
          body: stage.flag === "day" ? `بازدید «${prop?.title ?? ""}» تا کمتر از ۲۴ ساعت دیگر، در ${when} است.` : `بازدید «${prop?.title ?? ""}» ساعت ${when} است.`,
          url: "/dashboard/viewings",
          sms: { key: stage.key, vars: { name: person.name, propertyTitle: prop?.title ?? "", when } },
        });
      }
      viewings++;
    }
  }

  // 2) CRM alarms: tasks, reminders and meetings whose time has come.
  const alarmsDue = await db
    .select()
    .from(crmActivities)
    .where(and(eq(crmActivities.done, false), eq(crmActivities.reminderSent, false), lte(crmActivities.dueAt, now), gt(crmActivities.dueAt, earliest), inArray(crmActivities.kind, [...ALARM_KINDS])));
  for (const a of alarmsDue) {
    const claimed = await db.update(crmActivities).set({ reminderSent: true }).where(and(eq(crmActivities.id, a.id), eq(crmActivities.reminderSent, false))).returning({ id: crmActivities.id });
    if (claimed.length === 0) continue;
    const [agent] = await db.select({ phone: users.phone, name: users.name }).from(users).where(eq(users.id, a.ownerId)).limit(1);
    const [contact] = await db.select({ name: crmContacts.name }).from(crmContacts).where(eq(crmContacts.id, a.contactId)).limit(1);
    const label = a.kind === "meeting" ? "قرار ملاقات" : a.kind === "task" ? "تسک" : "آلارم پیگیری";
    await alertUser({
      userId: a.ownerId,
      phone: agent?.phone,
      kind: "crm_alarm",
      title: `${label}: ${contact?.name ?? "مشتری"}`,
      body: a.body.slice(0, 160),
      url: `/dashboard/crm/${a.contactId}`,
      sms: { key: "crm_alarm", vars: { name: agent?.name ?? "", label, contactName: contact?.name ?? "مشتری", detail: a.body.slice(0, 120) } },
    });
    alarms++;
  }

  return NextResponse.json({ ok: true, viewingReminders: viewings, crmAlarms: alarms, at: now.toISOString() });
}
