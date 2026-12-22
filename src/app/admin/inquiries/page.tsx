import { db } from "@/db";
import { cities, inquiries, inquiryResponses } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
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

  void inquiryResponses;

  return (
    <div className="space-y-6">
      <PageHeader title="استعلام‌های هوشمند رزرو" icon="MessageQuestion" subtitle={`${toFa(list.length)} استعلام`} />
      {list.length === 0 ? <EmptyState title="استعلامی نیست" icon="MessageQuestion" /> : (
        <Card>
          <Table
            head={<tr><TH>#</TH><TH>درخواست‌دهنده</TH><TH>شهر</TH><TH>تاریخ</TH><TH>نفرات</TH><TH>بودجه</TH><TH>ارسال شده به</TH><TH>پاسخ‌ها</TH><TH>وضعیت</TH></tr>}
          >
            {list.map(({ i, cityName, responseCount }) => (
              <tr key={i.id} className="hover:bg-base-200/60">
                <TD className="font-num text-base-content/60">{toFa(i.id)}</TD>
                <TD>
                  <Link href={`/admin/inquiries-monitor?id=${i.id}`} className="font-bold text-base-content hover:text-info">{i.requesterName}</Link>
                  <div className="text-[10px] text-base-content/60 font-num">{i.requesterPhone}</div>
                </TD>
                <TD className="text-base-content/70">{cityName ?? "—"}</TD>
                <TD className="text-[11px] text-base-content/70 font-num">
                  {new Date(i.checkIn).toLocaleDateString("fa-IR")}<br />
                  {new Date(i.checkOut).toLocaleDateString("fa-IR")}
                </TD>
                <TD className="font-num text-base-content">{toFa(i.guests)}</TD>
                <TD className="font-num text-success">{i.budget ? formatPrice(i.budget) : "—"}</TD>
                <TD className="font-num text-info">{toFa(i.notifiedCount)} میزبان</TD>
                <TD className="font-num font-bold text-success">{toFa(responseCount)}</TD>
                <TD><Link href={`/admin/inquiries-monitor?id=${i.id}`} className="inline-flex items-center gap-1">{i.status === "open" ? <Badge color="amber">باز</Badge> : <Badge color="green">{i.status}</Badge>} <span className="text-[10px] text-info">مانیتور ←</span></Link></TD>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </div>
  );
}
