import { db } from "@/db";
import { agencies, discountCodes, orders, packages } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
import CashReceiptButton from "./CashReceiptButton";

export const dynamic = "force-dynamic";

export default async function OrdersAdminPage() {
  const list = await db
    .select({ o: orders, pkgName: packages.name, code: discountCodes.code, agencyName: agencies.name })
    .from(orders)
    .leftJoin(packages, eq(orders.packageId, packages.id))
    .leftJoin(agencies, eq(orders.agencyId, agencies.id))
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
      <PageHeader title="سفارشات و پرداخت‌ها" subtitle="پرداخت آنلاین، صورتحساب نقدی و تمدید پکیج آژانس‌ها" />

      <div className="grid gap-3 md:grid-cols-3">
        <Stat label="پرداخت شده" value={toFa(totals?.paid ?? 0)} color="from-success to-secondary" />
        <Stat label="در انتظار پرداخت" value={toFa(totals?.pending ?? 0)} color="from-warning to-accent" />
        <Stat label="مجموع درآمد" value={formatPrice(totals?.revenue ?? 0)} color="from-info to-primary" />
      </div>

      {list.length === 0 ? <EmptyState title="هنوز سفارشی ثبت نشده" icon="Card" /> : (
        <Card>
          <Table
            head={<tr><TH>#</TH><TH>پکیج</TH><TH>آژانس</TH><TH>روش دریافت</TH><TH>مبلغ اصلی</TH><TH>تخفیف</TH><TH>کد تخفیف</TH><TH>مالیات</TH><TH>پرداخت نهایی</TH><TH>کد پیگیری / صورتحساب</TH><TH>وضعیت</TH><TH>عملیات</TH></tr>}
          >
            {list.map(({ o, pkgName, code, agencyName }) => (
              <tr key={o.id}>
                <TD className="font-num text-base-content/60">{toFa(o.id)}</TD>
                <TD className="font-bold text-base-content">{pkgName ?? "—"}</TD>
                <TD className="text-base-content">{agencyName ?? "—"}</TD>
                <TD className="text-xs text-base-content/70">{o.gateway === "cash" ? "نقدی" : o.gateway === "zarinpal" ? "زرین‌پال" : o.gateway}</TD>
                <TD className="font-num text-base-content/70">{formatPrice(o.amount)}</TD>
                <TD className="font-num text-error">- {formatPrice(o.discountAmount)}</TD>
                <TD className="font-mono text-[11px] text-base-content/60">{code ?? "—"}</TD>
                <TD className="font-num text-base-content/70">{formatPrice(o.tax)}</TD>
                <TD className="font-bold text-success font-num">{formatPrice(o.finalAmount)}</TD>
                <TD className="font-mono text-[10px] text-base-content/60">{o.gatewayRefId ?? o.gatewayAuthority?.slice(0, 20) ?? "—"}</TD>
                <TD>{o.status === "paid" ? <Badge color="green">پرداخت شده</Badge> : o.status === "pending" ? <Badge color="amber">در انتظار</Badge> : <Badge color="rose">ناموفق</Badge>}</TD>
                <TD>{o.gateway === "cash" && o.status === "pending" && o.agencyId ? <CashReceiptButton id={o.id} /> : "—"}</TD>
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
