import { Icon } from "@/components/Icon";
import { db } from "@/db";
import { cities, inquiries } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
import { InquiryAnalytics } from "@/components/analytics";
import { getInquiryStats } from "@/lib/stats";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function InquiriesAdminPage() {
  const list = await db
    .select({
      i: inquiries, cityName: cities.name,
      responseCount: sql<number>`(select count(*)::int from inquiry_responses where inquiry_id = ${inquiries.id})`,
    })
    .from(inquiries)
    .leftJoin(cities, eq(inquiries.cityId, cities.id))
    .orderBy(desc(inquiries.createdAt));

  const stats = await getInquiryStats();

  return (
    <div className="space-y-6">
      <PageHeader title="استعلام‌های هوشمند رزرو" icon="MessageQuestion" subtitle={`${toFa(list.length)} استعلام`} />
      <InquiryAnalytics stats={stats} />
      {list.length === 0 ? <EmptyState title="استعلامی نیست" icon="MessageQuestion" /> : (
        <Table
            head={<tr><TH>#</TH><TH>درخواست‌دهنده</TH><TH>شهر</TH><TH>تاریخ</TH><TH>نفرات</TH><TH>بودجه</TH><TH>ارسال شده به</TH><TH>پاسخ‌ها</TH><TH>وضعیت</TH></tr>}
          >
            {list.map(({ i, cityName, responseCount }) => (
              <tr key={i.id} className="hover:bg-base-200/60">
                <TD className="font-num text-base-content/60">{toFa(i.id)}</TD>
                <TD>
                  <Link href={`/admin/inquiries-monitor?id=${i.id}`} className="font-medium text-base-content hover:text-info">{i.requesterName}</Link>
                  <div className="text-2xs text-base-content/60 font-num">{i.requesterPhone}</div>
                </TD>
                <TD className="text-base-content/70">{cityName ?? "—"}</TD>
                <TD className="text-xs text-base-content/70 font-num">
                  {new Date(i.checkIn).toLocaleDateString("fa-IR")}<br />
                  {new Date(i.checkOut).toLocaleDateString("fa-IR")}
                </TD>
                <TD className="font-num text-base-content">{toFa(i.guests)}</TD>
                <TD className="font-num text-base-content">{i.budget ? formatPrice(i.budget) : "—"}</TD>
                <TD className="font-num text-info">{toFa(i.notifiedCount)} میزبان</TD>
                <TD className="font-num font-medium text-primary">{toFa(responseCount)}</TD>
                <TD><Link href={`/admin/inquiries-monitor?id=${i.id}`} className="inline-flex items-center gap-1">{i.status === "open" ? <Badge color="amber">باز</Badge> : <Badge color={i.status === "completed" ? "green" : "slate"}>{i.status === "completed" ? "نهایی شده" : "پایان مهلت"}</Badge>} <span className="text-2xs text-info">مانیتور <Icon name="ArrowLeft2" size={16} className="inline-block align-middle" /></span></Link></TD>
              </tr>
            ))}
          </Table>
      )}
    </div>
  );
}
