import { db } from "@/db";
import { hostRequests, users } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { formatJalali } from "@/lib/jalali";
import { toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
import HostRequestActions from "./HostRequestActions";

export const dynamic = "force-dynamic";

export default async function AdminHostRequestsPage() {
  const list = await db
    .select({ r: hostRequests, userName: users.name, userPhone: users.phone, userRole: users.role })
    .from(hostRequests)
    .leftJoin(users, eq(hostRequests.userId, users.id))
    .orderBy(desc(hostRequests.createdAt));

  return (
    <div className="space-y-6">
      <PageHeader title="درخواست‌های پنل میزبانی" icon="People" subtitle={`${toFa(list.length)} درخواست`} />
      {list.length === 0 ? <EmptyState title="درخواستی نیست" icon="Inbox" /> : (
        <Card>
          <Table
            head={<tr><TH>#</TH><TH>متقاضی</TH><TH>ملک</TH><TH>شهر</TH><TH>یادداشت</TH><TH>تاریخ</TH><TH>وضعیت</TH><TH>عملیات</TH></tr>}
          >
            {list.map(({ r, userName, userPhone }) => (
              <tr key={r.id} className="hover:bg-base-200/60">
                <TD className="font-num">{toFa(r.id)}</TD>
                <TD>
                  <div className="font-bold text-base-content">{r.fullName}</div>
                  <div className="text-[10px] text-base-content/60 font-num">{r.phone}</div>
                  <div className="text-[10px] text-base-content/50">حساب: {userName ?? "—"} ({userPhone ?? ""})</div>
                </TD>
                <TD className="text-base-content/70">{typeLabel(r.propertyType)}</TD>
                <TD className="text-base-content/70">{r.city ?? "—"}</TD>
                <TD className="max-w-[240px] text-[11px] text-base-content/60">{r.message ?? "—"}</TD>
                <TD className="text-[10px] text-base-content/60">{formatJalali(r.createdAt)}</TD>
                <TD>
                  {r.status === "pending" ? <Badge color="amber">در انتظار</Badge>
                    : r.status === "approved" ? <Badge color="green">تایید شده</Badge>
                    : <Badge color="rose">رد شده</Badge>}
                </TD>
                <TD><HostRequestActions id={r.id} status={r.status} /></TD>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </div>
  );
}

function typeLabel(t: string | null) {
  if (!t) return "—";
  const m: Record<string, string> = { villa: "ویلا", suite: "سوئیت", apartment: "آپارتمان", ecolodge: "بومگردی", hotel: "هتل" };
  return m[t] ?? t;
}
