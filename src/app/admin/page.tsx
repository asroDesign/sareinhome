import Link from "next/link";
import { db } from "@/db";
import { bookings, orders, properties, tickets, reports, inquiries } from "@/db/schema";
import { desc, sql } from "drizzle-orm";
import { formatNumber, formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { Icon } from "@/components/Icon";
import { propertyHref } from "@/lib/property-url";
import { DashboardCard, Delta, StatusBadge, TransactionRow, TimelineItem } from "@/components/ui";
import { ActivityBarChart, StatusDonut, GrowthRadial, Sparkline, CHART_COLORS } from "@/components/charts";
import { fillSeries, type DayBucket } from "@/lib/series";
import IncomeTabs from "./IncomeTabs";

export const dynamic = "force-dynamic";

/** % change of the last 3 days vs the first 3 days of a 7-day series. */
function periodGrowth(data: { value: number }[]): number {
  if (data.length < 6) return 0;
  const first = data.slice(0, 3).reduce((s, d) => s + d.value, 0);
  const last = data.slice(-3).reduce((s, d) => s + d.value, 0);
  if (first === 0) return last > 0 ? 100 : 0;
  return Math.round(((last - first) / first) * 100);
}

export default async function AdminDashboardPage() {
  const [statsRow] = await db.execute<{
    users: number; agencies: number; properties: number; published: number; pending: number;
    archived: number; rejected: number; contacts: number; reports: number; chats: number;
    tickets: number; openTickets: number; packages: number; discounts: number; orders: number;
    paidOrders: number; revenue: number; bookings: number; bookingRevenue: number;
    commission: number; sms: number; inquiries: number; faqs: number;
  }>(sql`
    select
      (select count(*)::int from users) as users,
      (select count(*)::int from agencies) as agencies,
      (select count(*)::int from properties) as properties,
      (select count(*)::int from properties where status = 'published') as published,
      (select count(*)::int from properties where status = 'pending') as pending,
      (select count(*)::int from properties where status = 'archived') as archived,
      (select count(*)::int from properties where status = 'rejected') as rejected,
      (select count(*)::int from contact_requests) as contacts,
      (select count(*)::int from reports) as reports,
      (select count(*)::int from chat_conversations) as chats,
      (select count(*)::int from tickets) as tickets,
      (select count(*)::int from tickets where status = 'open') as "openTickets",
      (select count(*)::int from packages) as packages,
      (select count(*)::int from discount_codes) as discounts,
      (select count(*)::int from orders) as orders,
      (select count(*)::int from orders where status = 'paid') as "paidOrders",
      coalesce((select sum(final_amount)::bigint::int from orders where status = 'paid'), 0) as revenue,
      (select count(*)::int from bookings) as bookings,
      coalesce((select sum(total)::bigint::int from bookings), 0) as "bookingRevenue",
      coalesce((select sum(commission)::bigint::int from bookings), 0) as commission,
      (select count(*)::int from sms_logs) as sms,
      (select count(*)::int from inquiries) as inquiries,
      (select count(*)::int from faqs) as faqs
  `).then((r) => r.rows);

  const s = statsRow ?? {
    users: 0, agencies: 0, properties: 0, published: 0, pending: 0, archived: 0, rejected: 0,
    contacts: 0, reports: 0, chats: 0, tickets: 0, openTickets: 0,
    packages: 0, discounts: 0, orders: 0, paidOrders: 0, revenue: 0,
    bookings: 0, bookingRevenue: 0, commission: 0, sms: 0, inquiries: 0, faqs: 0,
  };

  const [orderDays, bookingDays, orderCounts, bookingCounts] = await Promise.all([
    db.execute<{ day: string; value: number }>(sql`
      select to_char(created_at::date, 'YYYY-MM-DD') as day,
             coalesce(sum(final_amount)::bigint::int, 0) as value
      from orders where status = 'paid' and created_at >= now() - interval '7 days'
      group by 1`).then((r) => r.rows),
    db.execute<{ day: string; value: number }>(sql`
      select to_char(created_at::date, 'YYYY-MM-DD') as day,
             coalesce(sum(total)::bigint::int, 0) as value
      from bookings where created_at >= now() - interval '7 days' group by 1`).then((r) => r.rows),
    db.execute<{ day: string; value: number }>(sql`
      select to_char(created_at::date, 'YYYY-MM-DD') as day, count(*)::int as value
      from orders where created_at >= now() - interval '7 days' group by 1`).then((r) => r.rows),
    db.execute<{ day: string; value: number }>(sql`
      select to_char(created_at::date, 'YYYY-MM-DD') as day, count(*)::int as value
      from bookings where created_at >= now() - interval '7 days' group by 1`).then((r) => r.rows),
  ]);

  // Revenue: orders (paid) + bookings, merged by day.
  const mergedByDay = new Map<string, number>();
  for (const d of orderDays) mergedByDay.set(d.day, (mergedByDay.get(d.day) ?? 0) + d.value);
  for (const d of bookingDays) mergedByDay.set(d.day, (mergedByDay.get(d.day) ?? 0) + d.value);
  const revenueData = fillSeries(
    [...mergedByDay.entries()].map(([day, value]) => ({ day, value } satisfies DayBucket)),
    (label, b) => ({ label, value: b.value }),
  );
  const bookingsSeries = fillSeries(
    bookingCounts.map((d) => ({ day: d.day, value: d.value } satisfies DayBucket)),
    (label, b) => ({ label, value: b.value }),
  );
  const ordersSeries = fillSeries(
    orderCounts.map((d) => ({ day: d.day, value: d.value } satisfies DayBucket)),
    (label, b) => ({ label, value: b.value }),
  );

  const combinedSeries = bookingsSeries.map((b, i) => ({ label: b.label, a: b.value, b: ordersSeries[i]?.value ?? 0 }));
  const revenueGrowth = periodGrowth(revenueData);
  const bookingsGrowth = periodGrowth(bookingsSeries);

  const [recentProps, recentBookings, recentOrders, recentTickets, recentReports, recentInquiries] = await Promise.all([
    db.select({ id: properties.id, slug: properties.slug, title: properties.title, status: properties.status, price: properties.price, views: properties.views, createdAt: properties.createdAt })
      .from(properties).orderBy(desc(properties.createdAt)).limit(6),
    db.select().from(bookings).orderBy(desc(bookings.createdAt)).limit(5),
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(5),
    db.select().from(tickets).orderBy(desc(tickets.createdAt)).limit(5),
    db.select().from(reports).orderBy(desc(reports.createdAt)).limit(5),
    db.select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(5),
  ]);

  const timeline = [
    ...recentTickets.map((t) => ({ key: `t-${t.id}`, sortKey: t.createdAt.getTime(), icon: "Ticket" as const, tone: "warning" as const, title: `تیکت #${toFa(t.id)} — ${t.subject}`, time: formatJalali(t.createdAt), body: "وضعیت: " + (t.status === "open" ? "باز" : "بسته") })),
    ...recentReports.map((r) => ({ key: `r-${r.id}`, sortKey: r.createdAt.getTime(), icon: "Flag" as const, tone: "error" as const, title: `گزارش تخلف: ${r.reason}`, time: formatJalali(r.createdAt), body: r.description ?? "" })),
    ...recentInquiries.map((i) => ({ key: `i-${i.id}`, sortKey: i.createdAt.getTime(), icon: "MessageQuestion" as const, tone: "info" as const, title: `استعلام جدید از ${i.requesterName}`, time: formatJalali(i.createdAt), body: `${toFa(i.guests)} مهمان • ${toFa(i.notifiedCount)} میزبان مطلع شد` })),
  ].sort((a, b) => b.sortKey - a.sortKey).slice(0, 6);

  return (
    <div className="space-y-6 pb-8">
      {/* KPI strip — Modernize-style cards */}
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard title="کاربران" value={toFa(formatNumber(s.users))} caption="حساب‌های ثبت‌شده" href="/admin/users" icon="People" />
        <KpiCard title="آگهی منتشرشده" value={toFa(formatNumber(s.published))} caption={`${toFa(s.pending)} آگهی در انتظار بررسی`} href="/admin/properties?status=published" icon="House2" />
        <KpiCard title="رزروها" value={toFa(formatNumber(s.bookings))} caption="کل رزروهای ثبت‌شده" href="/admin/bookings" icon="Calendar1" delta={bookingsGrowth ? `${bookingsGrowth > 0 ? "+" : ""}${toFa(bookingsGrowth)}٪` : undefined} deltaUp={bookingsGrowth >= 0} />
        <KpiCard title="درآمد سفارش‌ها" value={formatPrice(s.revenue)} caption="سفارش‌های پرداخت‌شده" href="/admin/accounting" icon="MoneyRecive" delta={revenueGrowth ? `${revenueGrowth > 0 ? "+" : ""}${toFa(revenueGrowth)}٪` : undefined} deltaUp={revenueGrowth >= 0} />
      </div>

      {/* Row 1 — Modernize: SalesOverview (8) + YearlyBreakup / MonthlyEarnings (4) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <DashboardCard title="نمای کلی فروش" subtitle="رزروها و سفارش‌ها — ۷ روز اخیر" className="lg:col-span-8">
          <ActivityBarChart
            data={combinedSeries}
            aLabel="رزرو"
            bLabel="سفارش"
            height={370}
          />
        </DashboardCard>
        <div className="flex flex-col gap-6 lg:col-span-4">
          <DashboardCard title="رشد درآمد" subtitle="۳ روز اخیر در برابر ۳ روز اول بازه">
            <GrowthRadial value={revenueGrowth} label="رشد درآمد" height={155} />
            <div className="mt-4 flex items-center justify-center gap-4 text-sm">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-primary" /> ۷ روز اخیر</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-info" /> کل درآمد</span>
            </div>
            <p className="mt-2 text-center text-sm text-base-content/60">مجموع: <b className="font-num text-base-content">{formatPrice(s.revenue)}</b></p>
          </DashboardCard>
          <DashboardCard title="درآمد این هفته" subtitle="نسبت به هفته گذشته">
            <div className="flex items-end justify-between gap-4">
              <div>
                <div className="text-[18px] font-semibold leading-[1.6] font-num text-base-content">{formatPrice(s.revenue)}</div>
                <p className="mt-1 text-sm text-base-content/60">کمیسیون رزرو: <b className="font-num text-success">{formatPrice(s.commission)}</b></p>
              </div>
              <span className="badge badge-warning font-num">۷ روز اخیر</span>
            </div>
            <div className="mt-4">
              <Sparkline data={revenueData} height={60} />
            </div>
          </DashboardCard>
        </div>
      </div>

      {/* Row 2 — Modernize: RecentTransactions (4) + ProductPerformance (8) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <DashboardCard title="تراکنش‌های اخیر" subtitle="آخرین رزروهای ثبت‌شده" className="lg:col-span-4" padding={false}>
          <div className="divide-y divide-base-200 px-[30px] pb-[30px]">
            {recentBookings.length === 0 ? <EmptyRow text="رزروی ثبت نشده." /> : null}
            {recentBookings.map((b) => (
              <TransactionRow
                key={b.id}
                icon="Calendar1"
                tone="primary"
                title={b.guestName}
                subtitle={`${toFa(b.nights)} شب • ${b.status === "confirmed" ? "تأیید شده" : b.status === "pending" ? "در انتظار" : "لغو شده"}`}
                amount={formatPrice(b.total)}
              />
            ))}
          </div>
        </DashboardCard>
        <DashboardCard title="آمار وضعیت آگهی‌ها" subtitle="توزیع آگهی‌ها بر اساس وضعیت" className="lg:col-span-8">
          <StatusDonut
            centerLabel="آگهی"
            data={[
              { name: "منتشر شده", value: s.published, color: CHART_COLORS.primary },
              { name: "در انتظار", value: s.pending, color: CHART_COLORS.warning },
              { name: "آرشیو", value: s.archived, color: CHART_COLORS.neutral },
              { name: "رد شده", value: s.rejected, color: CHART_COLORS.error },
            ]}
          />
        </DashboardCard>
      </div>

      {/* Row 3 — income tabs, activity timeline, recent listings */}
      <div className="grid gap-6 lg:grid-cols-3">
        <DashboardCard title="درآمد و فعالیت" subtitle="۷ روز اخیر">
          <IncomeTabs income={revenueData} bookings={bookingsSeries} orders={ordersSeries} />
        </DashboardCard>
        <DashboardCard title="فعالیت اخیر" subtitle="تیکت‌ها، گزارش‌ها و استعلام‌ها">
          {timeline.length === 0 ? <EmptyRow text="فعالیتی ثبت نشده است." /> : (
            <ul>
              {timeline.map((item) => (
                <TimelineItem key={item.key} icon={item.icon} tone={item.tone} title={item.title} time={item.time}>
                  {item.body || undefined}
                </TimelineItem>
              ))}
            </ul>
          )}
        </DashboardCard>
        <DashboardCard title="آخرین آگهی‌ها" subtitle="تازه‌ترین آگهی‌های ثبت‌شده" padding={false}>
          <div className="divide-y divide-base-200 px-[30px] pb-[30px]">
            {recentProps.map((p) => (
              <Link key={p.id} href={propertyHref(p.slug)} className="flex items-center justify-between gap-3 py-3.5 hover:bg-base-200/50">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-base-content">{p.title}</div>
                  <div className="mt-1.5 flex items-center gap-2"><StatusBadge status={p.status} /><span className="text-xs text-base-content/60 font-num">{toFa(p.views)} بازدید</span></div>
                </div>
                <div className="text-sm font-bold text-success font-num">{formatPrice(p.price)}</div>
              </Link>
            ))}
            {recentProps.length === 0 ? <EmptyRow text="آگهی‌ای ثبت نشده است." /> : null}
          </div>
        </DashboardCard>
      </div>

      {/* Row 4 — needs attention + recent payments */}
      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardCard title="نیازمند رسیدگی" subtitle="مواردی که به اقدام شما نیاز دارند">
          <div className="grid gap-3 sm:grid-cols-2">
            <ActionAlert href="/admin/tickets" label="تیکت‌های باز" count={s.openTickets} tone="warning" />
            <ActionAlert href="/admin/reports" label="گزارش‌های تخلف" count={s.reports} tone="error" />
            <ActionAlert href="/admin/host-requests" label="درخواست میزبانی" tone="accent" />
            <ActionAlert href="/admin/properties?status=archived" label="آگهی‌های آرشیو" count={s.archived} tone="neutral" />
            <ActionAlert href="/admin/sms" label="پیامک‌ها" count={s.sms} tone="info" />
            <ActionAlert href="/admin/inquiries-monitor" label="مانیتور زنده استعلام" tone="primary" />
          </div>
        </DashboardCard>
        <DashboardCard title="آخرین پرداخت‌ها" subtitle="آخرین سفارش‌های ثبت‌شده" padding={false}>
          <div className="divide-y divide-base-200 px-[30px] pb-[30px]">
            {recentOrders.length === 0 ? <EmptyRow text="سفارشی ثبت نشده." /> : null}
            {recentOrders.map((o) => (
              <TransactionRow
                key={o.id}
                icon="Card"
                tone="success"
                title={`سفارش #${toFa(o.id)}`}
                subtitle={o.gatewayAuthority ? `Authority: ${o.gatewayAuthority.slice(0, 20)}…` : undefined}
                amount={formatPrice(o.finalAmount)}
              />
            ))}
          </div>
        </DashboardCard>
      </div>

      {/* Row 5 — inquiries */}
      <div className="grid gap-6 lg:grid-cols-3">
        <KpiCard title="استعلام‌های هوشمند" value={toFa(formatNumber(s.inquiries))} caption="کل استعلام‌های ثبت‌شده" href="/admin/inquiries" icon="MessageQuestion" />
        <KpiCard title="نیازمند بررسی" value={toFa(formatNumber(s.pending))} caption="آگهی‌های منتظر تأیید" href="/admin/properties?status=pending" icon="Warning2" />
        <KpiCard title="تیکت‌های باز" value={toFa(formatNumber(s.openTickets))} caption={`${toFa(s.tickets)} تیکت در مجموع`} href="/admin/tickets" icon="Ticket" />
      </div>
    </div>
  );
}

function EmptyRow({ text }: { text: string }) {
  return <div className="py-6 text-center text-sm text-base-content/60">{text}</div>;
}

/** Modernize-style KPI card: 18px/600 title, value, caption, icon avatar. */
function KpiCard({
  title, value, caption, href, icon, delta, deltaUp = true,
}: {
  title: string; value: string; caption?: string; href: string;
  icon: Parameters<typeof Icon>[0]["name"];
  delta?: string; deltaUp?: boolean;
}) {
  return (
    <Link href={href} className="block rounded-[7px] border border-base-300 bg-base-100 p-[30px] shadow-[0_2px_4px_rgba(0,0,0,0.08)] transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <h5 className="text-[18px] font-semibold leading-[1.6] text-base-content">{title}</h5>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Icon name={icon} size={22} /></span>
      </div>
      <div className="mt-3 text-[18px] font-semibold leading-[1.6] font-num text-base-content">{value}</div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {delta ? <Delta value={delta} up={deltaUp} /> : null}
        {caption ? <span className="text-sm text-base-content/60">{caption}</span> : null}
      </div>
    </Link>
  );
}

function ActionAlert({
  href, label, count, tone,
}: {
  href: string; label: string; count?: number; tone: "primary" | "warning" | "error" | "accent" | "info" | "neutral";
}) {
  const dot: Record<string, string> = {
    primary: "bg-primary", warning: "bg-warning", error: "bg-error",
    accent: "bg-accent", info: "bg-info", neutral: "bg-base-content/40",
  };
  return (
    <Link href={href} className="flex items-center gap-3 rounded-[7px] border border-base-300 bg-base-100 p-4 transition hover:border-primary/30 hover:shadow-sm">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot[tone]}`} />
      <span className="flex-1 text-sm font-medium text-base-content">{label}</span>
      {typeof count === "number" ? <span className="badge badge-ghost font-num">{toFa(count)}</span> : null}
    </Link>
  );
}
