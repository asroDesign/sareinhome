import Link from "next/link";
import { db } from "@/db";
import { bookings, orders, properties, tickets, reports, inquiries } from "@/db/schema";
import { desc, sql } from "drizzle-orm";
import { formatNumber, formatPrice, toFa } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { propertyHref } from "@/lib/property-url";
import { Panel, StatCard, StatusBadge } from "@/components/ui";
import { ActivityBarChart, RevenueAreaChart, StatusDonut, CHART_COLORS } from "@/components/charts";
import { fillSeries, type DayBucket } from "@/lib/series";

export const dynamic = "force-dynamic";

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

  // Activity: booking counts (a) and order counts (b) joined by day.
  const joined = new Map<string, { b: number; a: number }>();
  for (const d of orderCounts) joined.set(d.day, { b: d.value, a: joined.get(d.day)?.a ?? 0 });
  for (const d of bookingCounts) joined.set(d.day, { b: joined.get(d.day)?.b ?? 0, a: d.value });
  const activityChart = fillSeries(
    [...joined.entries()].map(([day, v]) => ({ day, value: v.b, second: v.a })),
    (label, b) => ({ label, b: b.value, a: b.second ?? 0 }),
  );

  const [recentProps, recentBookings, recentOrders, recentTickets, recentReports, recentInquiries] = await Promise.all([
    db.select({ id: properties.id, slug: properties.slug, title: properties.title, status: properties.status, price: properties.price, views: properties.views, createdAt: properties.createdAt })
      .from(properties).orderBy(desc(properties.createdAt)).limit(6),
    db.select().from(bookings).orderBy(desc(bookings.createdAt)).limit(5),
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(5),
    db.select().from(tickets).orderBy(desc(tickets.createdAt)).limit(5),
    db.select().from(reports).orderBy(desc(reports.createdAt)).limit(5),
    db.select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(5),
  ]);

  return (
    <div className="space-y-6 pb-8">
      {/* Welcome banner (Modernize style) */}
      <section className="card bg-neutral px-6 py-7 text-neutral-content shadow-sm sm:px-8 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="badge badge-primary gap-1"><Icon name="Sparkles" size={13} /> مرکز کنترل املاک‌یاب</div>
            <h1 className="mt-3 text-2xl font-black text-white sm:text-3xl">نمای کلی سامانه</h1>
            <p className="mt-2 max-w-xl text-sm leading-7 text-neutral-content/70">
              وضعیت کسب‌وکار، فعالیت‌های اخیر و موارد نیازمند رسیدگی را یکجا ببینید.
            </p>
          </div>
          <Link href="/" className="btn btn-ghost btn-sm border border-white/20 bg-white/5 text-white hover:bg-white/10">
            مشاهده وب‌سایت ←
          </Link>
        </div>
      </section>

      {/* Stat cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="کاربران" value={toFa(formatNumber(s.users))} caption="حساب‌های ثبت‌شده" href="/admin/users" icon="People" tone="info" />
        <StatCard label="آژانس‌ها" value={toFa(formatNumber(s.agencies))} caption="آژانس‌های سامانه" href="/admin/agencies" icon="Buildings2" tone="secondary" />
        <StatCard label="آگهی منتشرشده" value={toFa(formatNumber(s.published))} caption="قابل مشاهده برای کاربران" href="/admin/properties?status=published" icon="House2" tone="success" />
        <StatCard label="نیازمند بررسی" value={toFa(formatNumber(s.pending))} caption="آگهی‌های منتظر تأیید" href="/admin/properties?status=pending" icon="Warning2" tone="warning" />
        <StatCard label="رزروها" value={toFa(formatNumber(s.bookings))} caption="کل رزروهای اقامتگاه" href="/admin/bookings" icon="Calendar1" tone="primary" />
        <StatCard label="پرداخت موفق" value={toFa(formatNumber(s.paidOrders))} caption="سفارش‌های پرداخت‌شده" href="/admin/orders" icon="Card" tone="accent" />
        <StatCard label="درآمد سفارش‌ها" value={formatPrice(s.revenue)} caption="مجموع پرداخت موفق" href="/admin/accounting" icon="MoneyRecive" tone="success" priceMode />
        <StatCard label="کمیسیون رزرو" value={formatPrice(s.commission)} caption="درآمد ثبت‌شده از رزروها" href="/admin/accounting" icon="Chart" tone="info" priceMode />
      </div>

      {/* Charts row */}
      <div className="grid gap-5 xl:grid-cols-3">
        <Panel title="درآمد ۷ روز اخیر" subtitle="سفارش‌های پرداخت‌شده + رزروها" className="xl:col-span-2">
          <RevenueAreaChart data={revenueData} name="درآمد" />
        </Panel>
        <Panel title="وضعیت آگهی‌ها" subtitle="توزیع بر اساس وضعیت">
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
      </div>

      <Panel title="فعالیت روزانه" subtitle="رزروها و سفارش‌های جدید در ۷ روز اخیر">
        <ActivityBarChart data={activityChart} aLabel="رزرو" bLabel="سفارش" />
      </Panel>

      {/* Action-needed alerts */}
      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <ActionAlert href="/admin/tickets" label="تیکت‌های باز" count={s.openTickets} tone="warning" />
        <ActionAlert href="/admin/reports" label="گزارش‌های تخلف" count={s.reports} tone="error" />
        <ActionAlert href="/admin/host-requests" label="درخواست میزبانی" count={undefined} tone="accent" />
        <ActionAlert href="/admin/properties?status=archived" label="آگهی‌های آرشیو" count={s.archived} tone="neutral" />
        <ActionAlert href="/admin/sms" label="پیامک‌ها" count={s.sms} tone="info" />
      </section>

      {/* Recent activity */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="آخرین آگهی‌ها" link={{ href: "/admin/properties", label: "مدیریت آگهی‌ها" }} padding={false}>
          <div className="divide-y divide-base-200 px-5 sm:px-6">
            {recentProps.map((p) => (
              <Link key={p.id} href={propertyHref(p.slug)} className="flex items-center justify-between gap-3 py-3 text-xs hover:bg-base-50">
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-1 font-bold text-base-content">{p.title}</div>
                  <div className="mt-1 flex items-center gap-2"><StatusBadge status={p.status} /><span className="text-base-content/55 font-num">{toFa(p.views)} بازدید</span></div>
                </div>
                <div className="font-bold text-success font-num">{formatPrice(p.price)}</div>
              </Link>
            ))}
            {recentProps.length === 0 ? <EmptyRow text="آگهی‌ای ثبت نشده است." /> : null}
          </div>
        </Panel>

        <Panel title="آخرین پرداخت‌ها" link={{ href: "/admin/orders", label: "همه پرداخت‌ها" }} padding={false}>
          <div className="divide-y divide-base-200 px-5 sm:px-6">
            {recentOrders.length === 0 ? <EmptyRow text="سفارشی ثبت نشده." /> : null}
            {recentOrders.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <div className="font-bold text-base-content">سفارش #{toFa(o.id)}</div>
                  <div className="mt-0.5 text-[10px] text-base-content/55 font-num" dir="ltr">{o.gatewayAuthority?.slice(0, 20)}</div>
                </div>
                <div className="text-left">
                  <div className="font-bold text-success font-num">{formatPrice(o.finalAmount)}</div>
                  <StatusBadge status={o.status} />
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="رزروهای اخیر" link={{ href: "/admin/bookings", label: "همه رزروها" }} padding={false}>
          <div className="divide-y divide-base-200 px-5 sm:px-6">
            {recentBookings.length === 0 ? <EmptyRow text="رزروی ثبت نشده." /> : null}
            {recentBookings.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <div className="font-bold text-base-content">{b.guestName}</div>
                  <div className="mt-0.5 text-[10px] text-base-content/55 font-num">{toFa(b.nights)} شب • کمیسیون {toFa(b.commissionRate)}٪</div>
                </div>
                <div className="text-left">
                  <div className="font-bold text-success font-num">{formatPrice(b.total)}</div>
                  <div className="mt-1 text-[10px] text-base-content/55">سهم سیستم: <span className="font-num">{formatPrice(b.commission)}</span></div>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="تیکت‌های اخیر" link={{ href: "/admin/tickets", label: "همه تیکت‌ها" }} padding={false}>
          <div className="divide-y divide-base-200 px-5 sm:px-6">
            {recentTickets.length === 0 ? <EmptyRow text="تیکتی نیست." /> : null}
            {recentTickets.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <span className="font-bold text-base-content">#{toFa(t.id)} — {t.subject}</span>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="گزارش‌های تخلف" link={{ href: "/admin/reports", label: "همه گزارش‌ها" }} padding={false}>
          <div className="divide-y divide-base-200 px-5 sm:px-6">
            {recentReports.length === 0 ? <EmptyRow text="گزارشی نیست." /> : null}
            {recentReports.map((r) => (
              <div key={r.id} className="py-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 font-bold text-base-content"><Icon name="Flag" size={14} /> {r.reason}</span>
                  <StatusBadge status={r.status} />
                </div>
                {r.description ? <div className="mt-1 text-base-content/55">{r.description}</div> : null}
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="استعلام‌های هوشمند" link={{ href: "/admin/inquiries", label: "همه استعلام‌ها" }} padding={false}>
          <div className="divide-y divide-base-200 px-5 sm:px-6">
            {recentInquiries.length === 0 ? <EmptyRow text="استعلامی نیست." /> : null}
            {recentInquiries.map((i) => (
              <div key={i.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <span className="font-bold text-base-content">#{toFa(i.id)} — {i.requesterName}</span>
                <span className="badge badge-success badge-sm font-num">{toFa(i.notifiedCount)} میزبان</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function EmptyRow({ text }: { text: string }) {
  return <div className="py-6 text-center text-xs text-base-content/55">{text}</div>;
}

const ALERT_TONES: Record<string, string> = {
  warning: "border-warning/40 bg-warning/10 text-warning",
  error: "border-error/40 bg-error/10 text-error",
  accent: "border-accent/40 bg-accent/10 text-accent",
  neutral: "border-base-300 bg-base-100 text-base-content",
  info: "border-info/40 bg-info/10 text-info",
};

function ActionAlert({ href, label, count, tone }: { href: string; label: string; count?: number; tone: string }) {
  return (
    <Link href={href} className={`flex items-center justify-between rounded-xl border p-4 transition hover:shadow-sm ${ALERT_TONES[tone]}`}>
      <span className="text-xs font-bold">{label}</span>
      {count !== undefined ? (
        <b className="text-2xl font-black font-num">{toFa(count)}</b>
      ) : (
        <span className="text-sm font-bold">مدیریت ←</span>
      )}
    </Link>
  );
}
