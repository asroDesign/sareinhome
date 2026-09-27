import type { Metadata } from "next";
import { db } from "@/db";
import { orders, packages, users } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { Icon } from "@/components/Icon";
import { formatPrice, toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
import PayoutButton from "./PayoutButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "حسابداری و تسویه میزبانان", robots: { index: false } };

export default async function HostPayoutsPage() {
  // Per-host balance summary (from wallet_transactions)
  const balances = await db.execute<{
    userId: number; userName: string; userPhone: string;
    deposits: number; withdraws: number; bookingIncome: number; balance: number;
    bookingsCount: number; commissionPaid: number;
  }>(sql`
    select
      u.id as "userId", u.name as "userName", u.phone as "userPhone",
      coalesce(sum(case when wt.kind = 'deposit' then wt.amount else 0 end)::bigint::int, 0) as deposits,
      coalesce(sum(case when wt.kind = 'withdraw' then wt.amount else 0 end)::bigint::int, 0) as withdraws,
      coalesce(sum(case when wt.kind = 'booking' then wt.amount else 0 end)::bigint::int, 0) as "bookingIncome",
      coalesce(sum(case when wt.kind = 'withdraw' then -wt.amount else wt.amount end)::bigint::int, 0) as balance,
      (select count(*)::int from bookings b where b.host_id = u.id) as "bookingsCount",
      coalesce((select sum(commission)::bigint::int from bookings b where b.host_id = u.id and b.status in ('confirmed','completed')), 0) as "commissionPaid"
    from users u
    left join wallet_transactions wt on wt.user_id = u.id
    where u.role in ('host', 'admin')
    group by u.id, u.name, u.phone
    order by balance desc
  `).then((r) => r.rows);

  // Package sales revenue
  const [pkgRevenue] = await db.execute<{
    totalOrders: number; paidOrders: number; totalRevenue: number; thisMonthRevenue: number;
    packagesSold: number;
  }>(sql`
    select
      (select count(*)::int from orders) as "totalOrders",
      (select count(*)::int from orders where status = 'paid') as "paidOrders",
      coalesce((select sum(final_amount)::bigint::int from orders where status = 'paid'), 0) as "totalRevenue",
      coalesce((select sum(final_amount)::bigint::int from orders where status = 'paid' and created_at > now() - interval '30 days'), 0) as "thisMonthRevenue",
      (select count(*)::int from orders where status = 'paid' and package_id is not null) as "packagesSold"
  `).then((r) => r.rows);

  const pr = pkgRevenue ?? { totalOrders: 0, paidOrders: 0, totalRevenue: 0, thisMonthRevenue: 0, packagesSold: 0 };

  // Package sales breakdown (last 20)
  const packageSales = await db
    .select({
      o: orders, pkgName: packages.name, userName: users.name, userPhone: users.phone,
    })
    .from(orders)
    .leftJoin(packages, eq(orders.packageId, packages.id))
    .leftJoin(users, eq(orders.userId, users.id))
    .where(eq(orders.status, "paid"))
    .orderBy(desc(orders.createdAt))
    .limit(20);

  const totalBalance = balances.reduce((s, b) => s + b.balance, 0);
  const totalPending = balances.filter((b) => b.balance > 0).length;

  return (
    <div className="space-y-6">
      <PageHeader title="💰 حسابداری و تسویه میزبانان" subtitle="کیف پول میزبانان، درخواست‌های برداشت و فروش پکیج‌ها" />

      {/* Overview */}
      <div className="grid gap-3 md:grid-cols-4">
        <StatCard i="Wallet2" l="مجموع موجودی میزبانان" v={formatPrice(totalBalance)} color="from-emerald-500 to-teal-600" />
        <StatCard i="People" l="میزبانان با موجودی" v={toFa(totalPending)} color="from-indigo-500 to-purple-600" />
        <StatCard i="MoneyRecive" l="درآمد فروش پکیج (کل)" v={formatPrice(pr.totalRevenue)} color="from-amber-500 to-orange-600" />
        <StatCard i="Chart" l="درآمد ۳۰ روز اخیر" v={formatPrice(pr.thisMonthRevenue)} color="from-fuchsia-500 to-pink-600" />
      </div>

      {/* Host balances */}
      <div>
        <div className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900">
          <Icon name="Wallet2" size={20} color="#059669" variant="Bold" />
          موجودی کیف پول میزبانان
        </div>
        {balances.length === 0 ? <EmptyState title="میزبانی ثبت نشده" icon="👤" /> : (
          <Card>
            <Table
              head={<tr><TH>میزبان</TH><TH>رزروها</TH><TH>درآمد رزرو</TH><TH>برداشت</TH><TH>موجودی فعلی</TH><TH>عملیات</TH></tr>}
            >
              {balances.map((b) => (
                <tr key={b.userId} className="hover:bg-slate-50">
                  <TD>
                    <div className="font-bold text-slate-800">{b.userName}</div>
                    <div className="text-[10px] text-slate-500 font-num">{b.userPhone}</div>
                  </TD>
                  <TD className="font-num text-slate-700">{toFa(b.bookingsCount)}</TD>
                  <TD className="font-bold text-emerald-700 font-num">{formatPrice(b.bookingIncome)}</TD>
                  <TD className="font-bold text-rose-600 font-num">{formatPrice(b.withdraws)}</TD>
                  <TD>
                    <span className={`rounded-lg px-3 py-1 text-sm font-extrabold font-num ${b.balance > 0 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                      {formatPrice(b.balance)}
                    </span>
                  </TD>
                  <TD>
                    <PayoutActions userId={b.userId} balance={b.balance} />
                  </TD>
                </tr>
              ))}
            </Table>
          </Card>
        )}
      </div>

      {/* Package sales */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Icon name="Box1" size={20} color="#f59e0b" variant="Bold" />
            فروش پکیج‌ها
          </div>
          <div className="flex gap-2 text-[11px]">
            <Badge color="green">{toFa(pr.paidOrders)} پرداخت موفق</Badge>
            <Badge color="slate">{toFa(pr.totalOrders)} کل سفارش</Badge>
            <Badge color="indigo">{toFa(pr.packagesSold)} پکیج فروخته شده</Badge>
          </div>
        </div>
        {packageSales.length === 0 ? <EmptyState title="سفارشی ثبت نشده" icon="💳" /> : (
          <Card>
            <Table
              head={<tr><TH>#</TH><TH>پکیج</TH><TH>خریدار</TH><TH>مبلغ اصلی</TH><TH>تخفیف</TH><TH>پرداختی</TH><TH>کد پیگیری</TH></tr>}
            >
              {packageSales.map(({ o, pkgName, userName, userPhone }) => (
                <tr key={o.id}>
                  <TD className="font-num text-slate-500">#{toFa(o.id)}</TD>
                  <TD className="font-bold text-slate-800">{pkgName ?? "—"}</TD>
                  <TD>
                    {userName ? (<>
                      <div className="text-xs font-bold text-slate-700">{userName}</div>
                      <div className="text-[10px] text-slate-500 font-num">{userPhone}</div>
                    </>) : <span className="text-slate-400">—</span>}
                  </TD>
                  <TD className="font-num text-slate-600">{formatPrice(o.amount)}</TD>
                  <TD className="font-num text-rose-600">- {formatPrice(o.discountAmount)}</TD>
                  <TD className="font-bold text-emerald-700 font-num">{formatPrice(o.finalAmount)}</TD>
                  <TD className="font-mono text-[10px] text-slate-500">{o.gatewayRefId ?? o.gatewayAuthority?.slice(0, 16)}</TD>
                </tr>
              ))}
            </Table>
          </Card>
        )}
      </div>
    </div>
  );
}

function StatCard({ i, l, v, color }: { i: Parameters<typeof Icon>[0]["name"]; l: string; v: string; color: string }) {
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${color} p-4 text-white`}>
      <div className="flex items-center justify-between">
        <Icon name={i} size={22} color="white" variant="Bold" />
        <span className="text-xs opacity-80">{l}</span>
      </div>
      <div className="mt-2 text-lg font-extrabold font-num">{v}</div>
    </div>
  );
}

function PayoutActions({ userId, balance }: { userId: number; balance: number }) {
  return <PayoutButton userId={userId} balance={balance} />;
}
