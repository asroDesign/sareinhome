import Link from "next/link";
import { db } from "@/db";
import { bookings, orders, properties, tickets, reports, inquiries } from "@/db/schema";
import { desc, sql } from "drizzle-orm";
import { formatNumber, formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { Icon } from "@/components/Icon";
import { propertyHref } from "@/lib/property-url";
import { Panel, StatCard, StatusBadge, TransactionRow, TimelineItem } from "@/components/ui";
import { RevenueAreaChart, StatusDonut, GrowthRadial, Sparkline, CHART_COLORS } from "@/components/charts";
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
    <div className="space-y-5 pb-8">
      {/* Row 1 — welcome + 2×2 stat tiles (Sneat analytics) */}
      <div className="grid gap-5 xl:grid-cols-12">
        <section className="card border border-base-300 bg-base-100 p-6 xl:col-span-8 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-md">
              <h2 className="ds-title text-base-content">نمای کلی سامانه</h2>
              <p className="mt-2 ds-body leading-8 text-base-content/70">
                آگهی‌های منتشرشده، رزروها و استعلام‌های جدید را از همین‌جا مدیریت کنید.
                در حال حاضر <b className="font-num text-base-content">{toFa(s.published)}</b> آگهی منتشرشده و <b className="font-num text-base-content">{toFa(s.pending)}</b> آگهی در انتظار بررسی دارید.
              </p>
              <Link href="/admin/users" className="btn btn-outline btn-primary mt-5">مشاهده کاربران</Link>
            </div>
            <span className="grid h-24 w-24 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
              <Icon name="Sparkles" size={44} />
            </span>
          </div>
        </section>
        <div className="grid grid-cols-2 gap-5 xl:col-span-4">
          <StatCard label="کاربران" value={toFa(formatNumber(s.users))} caption="حساب‌های ثبت‌شده" href="/admin/users" icon="People" tone="info" />
          <StatCard label="آگهی منتشرشده" value={toFa(formatNumber(s.published))} caption="قابل مشاهده برای کاربران" href="/admin/properties?status=published" icon="House2" tone="success" />
          <StatCard label="رزروها" value={toFa(formatNumber(s.bookings))} delta={bookingsGrowth ? `${bookingsGrowth > 0 ? "+" : ""}${toFa(bookingsGrowth)}٪` : undefined} deltaUp={bookingsGrowth >= 0} href="/admin/bookings" icon="Calendar1" tone="primary" />
          <StatCard label="درآمد سفارش‌ها" value={formatPrice(s.revenue)} delta={revenueGrowth ? `${revenueGrowth > 0 ? "+" : ""}${toFa(revenueGrowth)}٪` : undefined} deltaUp={revenueGrowth >= 0} href="/admin/accounting" icon="MoneyRecive" tone="warning" />
        </div>
      </div>

      {/* Row 2 — total revenue (area + growth radial) + inquiries / pending */}
      <div className="grid gap-5 xl:grid-cols-12">
        <Panel title="درآمد ۷ روز اخیر" subtitle="سفارش‌های پرداخت‌شده + رزروها" className="xl:col-span-8">
          <div className="grid items-center gap-4 md:grid-cols-5">
            <div className="md:col-span-3">
              <RevenueAreaChart data={revenueData} name="درآمد" height={260} />
            </div>
            <div className="border-t border-base-200 pt-4 md:col-span-2 md:border-r md:border-t-0 md:pt-0 md:pr-5">
              <GrowthRadial value={revenueGrowth} label="رشد درآمد" subLabel="۳ روز اخیر در برابر ۳ روز اول بازه" />
              <div className="mt-3 flex items-center justify-center gap-4 ds-small">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-primary" /> ۷ روز اخیر</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-info" /> کل درآمد</span>
              </div>
              <p className="mt-2 text-center ds-caption text-base-content/55">مجموع: <b className="font-num text-base-content">{formatPrice(s.revenue)}</b></p>
            </div>
          </div>
        </Panel>
        <div className="flex flex-col gap-5 xl:col-span-4">
          <StatCard label="استعلام‌های هوشمند" value={toFa(formatNumber(s.inquiries))} caption="کل استعلام‌های ثبت‌شده" href="/admin/inquiries" icon="MessageQuestion" tone="info" />
          <StatCard label="نیازمند بررسی" value={toFa(formatNumber(s.pending))} caption="آگهی‌های منتظر تأیید" href="/admin/properties?status=pending" icon="Warning2" tone="error" />
        </div>
      </div>

      {/* Row 3 — order statistics / income tabs / transactions */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="آمار وضعیت آگهی‌ها" subtitle="توزیع بر اساس وضعیت">
          <StatusDonut
            centerLabel="آگهی"
            data={[
              { name: "منتشر شده", value: s.published, color: CHART_COLORS.primary },
              { name: "در انتظار", value: s.pending, color: CHART_COLORS.warning },
              { name: "آرشیو", value: s.archived, color: CHART_COLORS.neutral },
              { name: "رد شده", value: s.rejected, color: CHART_COLORS.error },
            ]}
          />
        </Panel>
        <Panel title="درآمد و فعالیت" subtitle="۷ روز اخیر">
          <IncomeTabs income={revenueData} bookings={bookingsSeries} orders={ordersSeries} />
        </Panel>
        <Panel title="تراکنش‌های اخیر" subtitle="آخرین رزروها" link={{ href: "/admin/bookings", label: "همه رزروها" }} padding={false}>
          <div className="divide-y divide-base-200 px-5 sm:px-6">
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
        </Panel>
      </div>

      {/* Row 4 — activity timeline + recent listings */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Panel title="فعالیت اخیر" subtitle="تیکت‌ها، گزارش‌ها و استعلام‌ها" className="lg:col-span-7">
          {timeline.length === 0 ? <EmptyRow text="فعالیتی ثبت نشده است." /> : (
            <ul>
              {timeline.map((item) => (
                <TimelineItem key={item.key} icon={item.icon} tone={item.tone} title={item.title} time={item.time}>
                  {item.body || undefined}
                </TimelineItem>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="آخرین آگهی‌ها" link={{ href: "/admin/properties", label: "مدیریت آگهی‌ها" }} className="lg:col-span-5" padding={false}>
          <div className="divide-y divide-base-200 px-5 sm:px-6">
            {recentProps.map((p) => (
              <Link key={p.id} href={propertyHref(p.slug)} className="flex items-center justify-between gap-3 py-3.5 hover:bg-base-50">
                <div className="min-w-0 flex-1">
                  <div className="truncate ds-small font-semibold text-base-content">{p.title}</div>
                  <div className="mt-1.5 flex items-center gap-2"><StatusBadge status={p.status} /><span className="ds-caption text-base-content/55 font-num">{toFa(p.views)} بازدید</span></div>
                </div>
                <div className="ds-small font-bold text-success font-num">{formatPrice(p.price)}</div>
              </Link>
            ))}
            {recentProps.length === 0 ? <EmptyRow text="آگهی‌ای ثبت نشده است." /> : null}
          </div>
        </Panel>
      </div>

      {/* Row 5 — needs attention + recent payments */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="نیازمند رسیدگی" subtitle="مواردی که به اقدام شما نیاز دارند">
          <div className="grid gap-3 sm:grid-cols-2">
            <ActionAlert href="/admin/tickets" label="تیکت‌های باز" count={s.openTickets} tone="warning" />
            <ActionAlert href="/admin/reports" label="گزارش‌های تخلف" count={s.reports} tone="error" />
            <ActionAlert href="/admin/host-requests" label="درخواست میزبانی" tone="accent" />
            <ActionAlert href="/admin/properties?status=archived" label="آگهی‌های آرشیو" count={s.archived} tone="neutral" />
            <ActionAlert href="/admin/sms" label="پیامک‌ها" count={s.sms} tone="info" />
            <ActionAlert href="/admin/inquiries-monitor" label="مانیتور زنده استعلام" tone="primary" />
          </div>
        </Panel>
        <Panel title="آخرین پرداخت‌ها" link={{ href: "/admin/orders", label: "همه پرداخت‌ها" }} padding={false}>
          <div className="divide-y divide-base-200 px-5 sm:px-6">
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
        </Panel>
      </div>

      {/* Row 6 — profile report sparkline */}
      <Panel title="گزارش عملکرد" subtitle="درآمد تجمیعی سامانه">
        <div className="grid items-center gap-6 md:grid-cols-3">
          <div>
            <span className="badge badge-warning font-num">۷ روز اخیر</span>
            <div className="mt-3 ds-display font-num text-base-content">{formatPrice(s.revenue)}</div>
            <p className="mt-1 ds-small text-base-content/60">درآمد سفارش‌های پرداخت‌شده • کمیسیون رزرو: <b className="font-num text-success">{formatPrice(s.commission)}</b></p>
          </div>
          <div className="md:col-span-2">
            <Sparkline data={revenueData} height={110} />
          </div>
        </div>
      </Panel>
    </div>
  );
}

function EmptyRow({ text }: { text: string }) {
  return <div className="py-6 text-center ds-small text-base-content/55">{text}</div>;
}

const ALERT_DOTS: Record<string, string> = {
  warning: "bg-warning",
  error: "bg-error",
  accent: "bg-accent",
  neutral: "bg-base-content/30",
  info: "bg-info",
  primary: "bg-primary",
};

function ActionAlert({ href, label, count, tone }: { href: string; label: string; count?: number; tone: string }) {
  return (
    <Link href={href} className="flex items-center justify-between gap-3 rounded-lg border border-base-300 bg-base-100 p-4 transition hover:border-base-content/25 hover:shadow-sm">
      <span className="flex items-center gap-2 ds-small font-semibold text-base-content">
        <span className={`h-2 w-2 shrink-0 rounded-full ${ALERT_DOTS[tone] ?? ALERT_DOTS.neutral}`} aria-hidden="true" />
        {label}
      </span>
      {count !== undefined ? (
        <b className="ds-display font-num text-base-content">{toFa(count)}</b>
      ) : (
        <span className="ds-small font-semibold text-base-content/50">مدیریت ←</span>
      )}
    </Link>
  );
}
