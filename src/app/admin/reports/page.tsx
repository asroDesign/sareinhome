import Link from "next/link";
import { db } from "@/db";
import { properties, reports } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
import ReportActions from "./ReportActions";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";

export default async function ReportsAdminPage() {
  const list = await db
    .select({ r: reports, propTitle: properties.title, propSlug: properties.slug })
    .from(reports)
    .leftJoin(properties, eq(reports.propertyId, properties.id))
    .orderBy(desc(reports.createdAt));

  return (
    <div className="space-y-6">
      <PageHeader title="گزارش‌های تخلف" icon="Flag" subtitle={`${toFa(list.length)} گزارش`} />
      {list.length === 0 ? <EmptyState title="گزارشی نیست" icon="Flag" /> : (
        <Card>
          <Table
            head={<tr><TH>#</TH><TH>ملک</TH><TH>دلیل</TH><TH>توضیحات</TH><TH>وضعیت</TH><TH>تاریخ</TH><TH>عملیات</TH></tr>}
          >
            {list.map(({ r, propTitle, propSlug }) => (
              <tr key={r.id} className="hover:bg-base-200/60">
                <TD className="font-num text-base-content/60">{toFa(r.id)}</TD>
                <TD>
                  {propSlug ? (
                    <Link href={propertyHref(propSlug)} className="line-clamp-1 max-w-[240px] font-bold text-base-content hover:text-success">{propTitle}</Link>
                  ) : "—"}
                </TD>
                <TD className="font-bold text-error">{r.reason}</TD>
                <TD className="text-base-content/70">{r.description ?? "—"}</TD>
                <TD>{r.status === "open" ? <Badge color="rose">باز</Badge> : <Badge color="green">بررسی شد</Badge>}</TD>
                <TD className="text-[11px] text-base-content/60 font-num">{new Date(r.createdAt).toLocaleDateString("fa-IR")}</TD>
                <TD><ReportActions id={r.id} status={r.status} propertyId={r.propertyId} /></TD>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </div>
  );
}
