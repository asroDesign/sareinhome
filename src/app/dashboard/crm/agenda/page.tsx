import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { crmActivities, crmContacts } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { ACTIVITY_KINDS } from "@/lib/crm-constants";
import { PageHeader, Panel, EmptyState, Badge } from "@/components/ui";
import { formatTehran, tehranDayStart } from "@/lib/viewings";
import { toFa } from "@/lib/format";
import { ActivityRow } from "../CrmClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "برنامه پیگیری", robots: { index: false } };

const KIND_LABEL = Object.fromEntries(ACTIVITY_KINDS.map((k) => [k.key, k.label]));

type Item = { id: number; contactId: number; kind: string; body: string; dueAt: Date | null; name: string };

export default async function AgendaPage() {
  const user = (await getSessionUser())!;
  const now = new Date();
  const tomorrowStart = tehranDayStart(now, 1);
  const weekEnd = tehranDayStart(now, 8);

  const open = await db
    .select({ id: crmActivities.id, contactId: crmActivities.contactId, kind: crmActivities.kind, body: crmActivities.body, dueAt: crmActivities.dueAt, name: crmContacts.name })
    .from(crmActivities)
    .innerJoin(crmContacts, eq(crmActivities.contactId, crmContacts.id))
    .where(and(eq(crmActivities.ownerId, user.id), eq(crmActivities.done, false)))
    .orderBy(asc(crmActivities.dueAt))
    .limit(500);

  const overdue: Item[] = [], today: Item[] = [], week: Item[] = [], later: Item[] = [], undated: Item[] = [];
  for (const a of open as Item[]) {
    if (!a.dueAt) undated.push(a);
    else if (a.dueAt < now) overdue.push(a);
    else if (a.dueAt < tomorrowStart) today.push(a);
    else if (a.dueAt < weekEnd) week.push(a);
    else later.push(a);
  }

  const groups: { title: string; hint: string; items: Item[]; tone: "error" | "primary" | "info" | "neutral" }[] = [
    { title: "عقب‌افتاده", hint: "زمان گذشته و هنوز انجام نشده", items: overdue, tone: "error" },
    { title: "امروز", hint: "تا پایان امروز (به وقت تهران)", items: today, tone: "primary" },
    { title: "۷ روز آینده", hint: "در یک هفتهٔ آینده", items: week, tone: "info" },
    { title: "بعدتر", hint: "زمان‌های دورتر", items: later, tone: "neutral" },
    { title: "بدون زمان", hint: "تسک‌هایی که زمان ندارند", items: undated, tone: "neutral" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="برنامه پیگیری" icon="Calendar1" subtitle={`${toFa(open.length)} کار باز · آلارم و قرار ملاقات با پیامک برای شما ارسال می‌شود`} />
      <nav className="tabs tabs-box w-fit" aria-label="بخش‌های پیگیری">
        <Link href="/dashboard/crm" className="tab">مشتریان</Link>
        <Link href="/dashboard/crm/agenda" className="tab tab-active">برنامه و آلارم‌ها</Link>
        <Link href="/dashboard/crm/listings" className="tab">آگهی‌ها و فایل‌ها</Link>
      </nav>

      {open.length === 0 ? (
        <EmptyState title="کار بازی ندارید" description="از صفحهٔ هر مشتری می‌توانید تسک، آلارم یا قرار ملاقات ثبت کنید." icon="Calendar1" action={{ href: "/dashboard/crm", label: "مشتریان" }} />
      ) : null}

      {groups.filter((g) => g.items.length > 0).map((g) => (
        <Panel key={g.title} title={`${g.title} (${toFa(g.items.length)})`} subtitle={g.hint}>
          <ul className="divide-y divide-base-300">
            {g.items.map((a) => (
              <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Link href={`/dashboard/crm/${a.contactId}`} className="font-medium text-primary hover:underline">{a.name}</Link>
                    <Badge tone={g.tone}>{KIND_LABEL[a.kind] ?? a.kind}</Badge>
                  </div>
                  <p className="mt-1 text-xs leading-6 text-base-content/75">{a.body}</p>
                  <div className="mt-1 font-num text-xs text-base-content/60">{a.dueAt ? formatTehran(a.dueAt) : "بدون زمان"}</div>
                </div>
                <ActivityRow id={a.id} done={false} />
              </li>
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  );
}
