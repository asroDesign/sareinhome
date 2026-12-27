import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { properties, propertyViewings, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { PageHeader, EmptyState, Panel, Table, TH, TD, Badge } from "@/components/ui";
import { formatTehran } from "@/lib/viewings";
import { propertyHref } from "@/lib/property-url";
import { toFa } from "@/lib/format";
import ViewingActions from "./ViewingActions";
import AvailabilityEditor from "./AvailabilityEditor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "قرار بازدیدها", robots: { index: false } };

const STATUS_LABEL: Record<string, { label: string; tone: "warning" | "success" | "error" | "info" | "neutral" }> = {
  requested: { label: "در انتظار تأیید", tone: "warning" },
  reschedule_proposed: { label: "زمان جدید پیشنهاد شده", tone: "info" },
  confirmed: { label: "تأیید شده", tone: "success" },
  cancelled: { label: "لغو شده", tone: "error" },
  done: { label: "انجام شده", tone: "info" },
};

export default async function ViewingsPage() {
  const user = (await getSessionUser())!;
  const requester = users;
  const rows = await db
    .select({
      id: propertyViewings.id,
      status: propertyViewings.status,
      scheduledAt: propertyViewings.scheduledAt,
      note: propertyViewings.note,
      proposedAt: propertyViewings.proposedAt,
      ownerId: propertyViewings.ownerId,
      requesterId: propertyViewings.requesterId,
      title: properties.title,
      slug: properties.slug,
      requesterName: requester.name,
      requesterPhone: requester.phone,
    })
    .from(propertyViewings)
    .innerJoin(properties, eq(propertyViewings.propertyId, properties.id))
    .innerJoin(requester, eq(propertyViewings.requesterId, requester.id))
    .where(or(eq(propertyViewings.ownerId, user.id), eq(propertyViewings.requesterId, user.id)))
    .orderBy(desc(propertyViewings.scheduledAt))
    .limit(200);

  const incoming = rows.filter((r) => r.ownerId === user.id);
  const mine = rows.filter((r) => r.requesterId === user.id);

  return (
    <div className="space-y-6">
      <PageHeader title="قرار بازدیدها" icon="Calendar1" subtitle={`${toFa(incoming.length)} درخواست برای آگهی‌های شما · ${toFa(mine.length)} بازدید درخواستی شما`} />

      <Panel title="ساعت‌های بازدید من" subtitle="بازدیدکننده فقط در این بازه‌ها می‌تواند زمان آزاد انتخاب کند. اگر خالی باشد، زمان را خودش وارد می‌کند.">
        <AvailabilityEditor />
      </Panel>

      <Panel title="درخواست بازدید آگهی‌های من" subtitle="تأیید، لغو یا پیشنهاد زمان دیگر. یادآوری ۲۴ ساعت و ۱ ساعت قبل برای هر دو طرف ارسال می‌شود.">
        {incoming.length === 0 ? (
          <EmptyState title="درخواستی ثبت نشده است" description="وقتی بازدیدکننده‌ای قرار بگذارد، اینجا نمایش داده می‌شود." icon="Calendar1" />
        ) : (
          <Table head={<tr><TH>آگهی</TH><TH>بازدیدکننده</TH><TH>زمان</TH><TH>وضعیت</TH><TH>عملیات</TH></tr>}>
            {incoming.map((r) => (
              <tr key={r.id}>
                <TD><Link href={propertyHref(r.slug)} className="font-medium text-primary hover:underline">{r.title}</Link>{r.note ? <div className="text-xs text-base-content/60">{r.note}</div> : null}</TD>
                <TD><div>{r.requesterName}</div><div className="font-num text-xs text-base-content/60" dir="ltr">{r.requesterPhone}</div></TD>
                <TD className="font-num">{formatTehran(r.scheduledAt)}{r.status === "reschedule_proposed" && r.proposedAt ? <div className="text-xs text-info">پیشنهاد: {formatTehran(r.proposedAt)}</div> : null}</TD>
                <TD><Badge tone={STATUS_LABEL[r.status]?.tone ?? "neutral"}>{STATUS_LABEL[r.status]?.label ?? r.status}</Badge></TD>
                <TD><ViewingActions id={r.id} status={r.status} role="owner" /></TD>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Panel title="بازدیدهای درخواستی من" subtitle="می‌توانید قرار خود را تا قبل از بازدید لغو کنید.">
        {mine.length === 0 ? (
          <EmptyState title="هنوز قرار بازدیدی ندارید" description="در صفحهٔ هر آگهی می‌توانید زمان بازدید را انتخاب کنید." icon="Calendar1" action={{ href: "/properties", label: "مشاهدهٔ آگهی‌ها" }} />
        ) : (
          <Table head={<tr><TH>آگهی</TH><TH>زمان</TH><TH>وضعیت</TH><TH>عملیات</TH></tr>}>
            {mine.map((r) => (
              <tr key={r.id}>
                <TD><Link href={propertyHref(r.slug)} className="font-medium text-primary hover:underline">{r.title}</Link></TD>
                <TD className="font-num">{formatTehran(r.scheduledAt)}{r.status === "reschedule_proposed" && r.proposedAt ? <div className="text-xs text-info">پیشنهاد مالک: {formatTehran(r.proposedAt)}</div> : null}</TD>
                <TD><Badge tone={STATUS_LABEL[r.status]?.tone ?? "neutral"}>{STATUS_LABEL[r.status]?.label ?? r.status}</Badge></TD>
                <TD><ViewingActions id={r.id} status={r.status} role="visitor" />{r.status === "confirmed" ? <a href={`/api/viewings/${r.id}/ics`} className="mt-2 inline-block text-xs text-primary hover:underline">افزودن به تقویم</a> : null}</TD>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  );
}
