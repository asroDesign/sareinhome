import { db } from "@/db";
import { discountCodes, orders, packages } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";

export const dynamic = "force-dynamic";

export default async function OrdersAdminPage() {
  const list = await db
    .select({ o: orders, pkgName: packages.name, code: discountCodes.code })
    .from(orders)
    .leftJoin(packages, eq(orders.packageId, packages.id))
    .leftJoin(discountCodes, eq(orders.discountCodeId, discountCodes.id))
    .orderBy(desc(orders.createdAt))
    .limit(100);

  const [totals] = await db.execute<{ paid: number; pending: number; revenue: number }>(sql`
    select
      (select count(*)::int from orders where status = 'paid') as paid,
      (select count(*)::int from orders where status = 'pending') as pending,
      coalesce((select sum(final_amount)::bigint::int from orders where status = 'paid'), 0) as revenue
  `).then((r) => r.rows);

  return (
    <div className="space-y-6">
      <PageHeader title="💳 سفارشات و پرداخت‌ها" subtitle="پرداخت‌های زرین‌پال" />

      <div className="grid gap-3 md:grid-cols-3">
        <Stat label="پرداخت شده" value={toFa(totals?.paid ?? 0)} color="from-emerald-500 to-teal-600" />
        <Stat label="در انتظار پرداخت" value={toFa(totals?.pending ?? 0)} color="from-amber-500 to-orange-600" />
        <Stat label="مجموع درآمد" value={formatPrice(totals?.revenue ?? 0)} color="from-indigo-500 to-purple-600" />
      </div>

      {list.length === 0 ? <EmptyState title="هنوز سفارشی ثبت نشده" icon="💳" /> : (
        <Card>
          <Table
            head={<tr><TH>#</TH><TH>پکیج</TH><TH>مبلغ اصلی</TH><TH>تخفیف</TH><TH>کد تخفیف</TH><TH>مالیات</TH><TH>پرداخت نهایی</TH><TH>کد پیگیری</TH><TH>وضعیت</TH></tr>}
          >
            {list.map(({ o, pkgName, code }) => (
              <tr key={o.id}>
                <TD className="font-num text-slate-500">{toFa(o.id)}</TD>
                <TD className="font-bold text-slate-800">{pkgName ?? "—"}</TD>
                <TD className="font-num text-slate-600">{formatPrice(o.amount)}</TD>
                <TD className="font-num text-rose-600">- {formatPrice(o.discountAmount)}</TD>
                <TD className="font-mono text-[11px] text-slate-500">{code ?? "—"}</TD>
                <TD className="font-num text-slate-600">{formatPrice(o.tax)}</TD>
                <TD className="font-bold text-emerald-700 font-num">{formatPrice(o.finalAmount)}</TD>
                <TD className="font-mono text-[10px] text-slate-500">{o.gatewayRefId ?? o.gatewayAuthority?.slice(0, 20)}</TD>
                <TD>{o.status === "paid" ? <Badge color="green">پرداخت شده</Badge> : o.status === "pending" ? <Badge color="amber">در انتظار</Badge> : <Badge color="rose">ناموفق</Badge>}</TD>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${color} p-4 text-white`}>
      <div className="text-xs opacity-80">{label}</div>
      <div className="mt-2 text-xl font-extrabold font-num">{value}</div>
    </div>
  );
}
