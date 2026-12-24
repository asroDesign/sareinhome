import { Thumb } from "@/components/Thumb";
import { Suspense } from "react";
import Link from "next/link";
import { desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, inquiries, orders, properties, reports, tickets } from "@/db/schema";
import { formatNumber, formatMoney, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { propertyHref } from "@/lib/property-url";
import { getDashboardSeries, getDashboardTotals } from "@/lib/admin-dashboard";
import { growth } from "@/lib/series";
import { Icon, type IconProps } from "@/components/Icon";
import { DashboardCard, RoundDelta } from "@/components/ui";
import { BreakupDonut, ChartLegend, HighlightBarChart, MiniBarChart, Sparkline } from "@/components/charts";
import { CHART_COLORS } from "@/lib/chart-colors";
import { parsePeriod } from "@/lib/reports";
import { ReportsSkeleton } from "@/components/reports";
import AdminReports from "./AdminReports";
import RevenueUpdates, { type RevenueRow } from "./RevenueUpdates";

export const dynamic = "force-dynamic";

/** Modernize solid pill chips used in the Product Performance table. */
const LISTING_STATUS: Record<string, { label: string; cls: string }> = {
  published: { label: "منتشر شده", cls: "bg-success text-white" },
  pending: { label: "در انتظار", cls: "bg-warning text-white" },
  rejected: { label: "رد شده", cls: "bg-error text-white" },
  archived: { label: "آرشیو", cls: "bg-secondary text-white" },
  draft: { label: "پیش‌نویس", cls: "bg-base-content/60 text-base-100" },
};

const TILE = {
  primary: "bg-primary/12 text-primary",
  warning: "bg-warning/12 text-warning",
  secondary: "bg-secondary/12 text-secondary",
  error: "bg-error/12 text-error",
  success: "bg-success/12 text-success",
  info: "bg-info/12 text-info",
} as const;

/**
 * Admin home — the Modernize dashboard, mirrored for RTL. The wrapper
 * switches DaisyUI to the `modernize` theme, so every token below it
 * (colours, 7px radii, elevation shadow) comes from that template.
 */
export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const days = parsePeriod((await searchParams).days);
  const [t, series, topListings, events] = await Promise.all([
    getDashboardTotals(),
    getDashboardSeries(),
    db.select({
      id: properties.id, slug: properties.slug, title: properties.title, status: properties.status,
      cover: properties.coverImage, views: properties.views,
      bookings: sql<number>`(select count(*)::int from bookings b where b.property_id = ${sql.raw('"properties"."id"')} and b.status <> 'cancelled')`.as("booking_count"),
      revenue: sql<number>`(select coalesce(sum(b.total), 0)::float8 from bookings b where b.property_id = ${sql.raw('"properties"."id"')} and b.status <> 'cancelled')`.as("booking_revenue"),
    }).from(properties).orderBy(sql`booking_revenue desc`, desc(properties.views)).limit(5),
    getRecentEvents(),
  ]);

  const { months, days: lastDays } = series;
  const thisMonth = months[months.length - 1];
  const lastMonth = months[months.length - 2];
  const toRevenue = (r: { label: string; commission: number; orderTotal: number }): RevenueRow => ({ label: r.label, commission: r.commission, orders: r.orderTotal });
  const monthIncome = thisMonth.commission + thisMonth.orderTotal;
  const lastIncome = lastMonth.commission + lastMonth.orderTotal;
  const recentInquiries = lastDays.reduce((s, d) => s + d.inquiries, 0);
  const answerRate = t.inquiries ? Math.round((t.inquiriesAnswered / t.inquiries) * 100) : 0;

  return (
    <div data-theme="modernize" className="space-y-6">
      <h1 className="sr-only">پیشخوان مدیریت</h1>

      {/* Pastel tiles */}
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 xl:grid-cols-6">
        <Tile tone="primary" icon="People" label="کاربران" value={t.users} href="/admin/users" />
        <Tile tone="warning" icon="House2" label="آگهی منتشرشده" value={t.published} href="/admin/properties?status=published" />
        <Tile tone="secondary" icon="Calendar1" label="رزروها" value={t.bookings} href="/admin/bookings" />
        <Tile tone="error" icon="MessageQuestion" label="استعلام‌ها" value={t.inquiries} href="/admin/inquiries" />
        <Tile tone="success" icon="Card" label="سفارش پرداخت‌شده" value={t.paidOrders} href="/admin/orders" />
        <Tile tone="info" icon="Ticket" label="تیکت باز" value={t.openTickets} href="/admin/tickets" />
      </div>

      {/* Revenue Updates + Yearly Breakup + Monthly Earnings */}
      <div className="grid gap-6 xl:grid-cols-3">
        <RevenueUpdates className="xl:col-span-2" months={months.map(toRevenue)} days={lastDays.map(toRevenue)} />
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-1">
          <DashboardCard title={`درآمد سال ${toFa(series.year)}`}>
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="mb-3 text-xl font-semibold font-num text-base-content">{formatMoney(series.revenueThisYear)}</div>
                <RoundDelta value={growth(series.revenueThisYear, series.revenueLastYear)} caption="نسبت به پارسال" />
                <ChartLegend
                  className="mt-7"
                  items={[{ label: toFa(series.year), color: CHART_COLORS.primary }, { label: toFa(series.year - 1), color: "color-mix(in srgb, var(--color-primary) 18%, var(--color-base-100))" }]}
                />
              </div>
              <BreakupDonut
                money
                size={124}
                data={[
                  { name: toFa(series.year), value: series.revenueThisYear, color: CHART_COLORS.primary },
                  { name: toFa(series.year - 1), value: series.revenueLastYear, color: "color-mix(in srgb, var(--color-primary) 18%, var(--color-base-100))" },
                ]}
              />
            </div>
          </DashboardCard>
          <DashboardCard
            title="درآمد این ماه"
            action={<span className="grid size-11 place-items-center rounded-full bg-secondary text-white"><Icon name="MoneyRecive" size={24} /></span>}
            footer={<Sparkline money name="درآمد" height={64} data={months.map((m) => ({ label: m.label, value: m.commission + m.orderTotal }))} />}
          >
            <div className="-mt-3 mb-3 text-xl font-semibold font-num text-base-content">{formatMoney(monthIncome)}</div>
            <RoundDelta value={growth(monthIncome, lastIncome)} caption="نسبت به ماه قبل" />
          </DashboardCard>
        </div>
      </div>

      {/* Bookings by month + inquiries/bookings minis + solid goal card */}
      <div className="grid gap-6 xl:grid-cols-3">
        <DashboardCard title="رزروهای ماهانه" subtitle="تعداد رزرو ثبت‌شده در شش ماه اخیر">
          <HighlightBarChart height={236} name="رزرو" data={months.slice(-6).map((m) => ({ label: m.label, value: m.bookings }))} />
          <div className="mt-5 grid grid-cols-2 gap-4">
            <IconFigure icon="Calendar1" tone="primary" label="تکمیل‌شده" value={toFa(formatNumber(t.bookingsCompleted))} />
            <IconFigure icon="CloseCircle" tone="error" label="لغوشده" value={toFa(formatNumber(t.bookingsCancelled))} />
          </div>
        </DashboardCard>

        <div className="grid gap-6 sm:grid-cols-2">
          <DashboardCard
            padding={false}
            footer={<Sparkline name="استعلام" height={72} data={lastDays.map((d) => ({ label: d.label, value: d.inquiries }))} />}
          >
            <div className="px-6 pt-6">
              <div className="text-sm text-base-content/75">استعلام‌ها</div>
              <div className="mt-1 text-xl font-semibold font-num text-base-content">{toFa(formatNumber(thisMonth.inquiries))}</div>
              <div className="mt-2"><RoundDelta value={growth(thisMonth.inquiries, lastMonth.inquiries)} /></div>
            </div>
          </DashboardCard>
          <DashboardCard padding={false}>
            <div className="p-6">
              <div className="text-sm text-base-content/75">رزروهای این ماه</div>
              <div className="mt-1 text-xl font-semibold font-num text-base-content">{toFa(formatNumber(thisMonth.bookings))}</div>
              <div className="mb-5 mt-2"><RoundDelta value={growth(thisMonth.bookings, lastMonth.bookings)} /></div>
              <MiniBarChart height={64} name="رزرو" data={lastDays.map((d) => ({ label: d.label, value: d.bookings }))} />
            </div>
          </DashboardCard>
          <DashboardCard padding={false} className="sm:col-span-2">
            <div className="flex items-center justify-between gap-4 p-6">
              <div>
                <h2 className="text-lg font-semibold text-base-content">وضعیت آگهی‌ها</h2>
                <ul className="mt-3 space-y-1.5 text-sm">
                  <StatusLine color="bg-primary" label="منتشر شده" value={t.published} />
                  <StatusLine color="bg-warning" label="در انتظار" value={t.pending} />
                  <StatusLine color="bg-secondary" label="آرشیو" value={t.archived} />
                  <StatusLine color="bg-error" label="رد شده" value={t.rejected} />
                </ul>
              </div>
              <BreakupDonut
                size={124}
                data={[
                  { name: "منتشر شده", value: t.published, color: CHART_COLORS.primary },
                  { name: "در انتظار", value: t.pending, color: CHART_COLORS.warning },
                  { name: "آرشیو", value: t.archived, color: CHART_COLORS.secondary },
                  { name: "رد شده", value: t.rejected, color: CHART_COLORS.error },
                ]}
              />
            </div>
          </DashboardCard>
        </div>

        <section className="card overflow-hidden bg-primary text-primary-content shadow-modernize">
          <div className="p-7.5">
            <h2 className="text-lg font-semibold">عملکرد استعلام‌ها</h2>
            <p className="text-sm opacity-85">{toFa(recentInquiries)} استعلام در ۱۴ روز اخیر</p>
          </div>
          <div className="m-2 mt-auto space-y-6 rounded-box bg-base-100 p-6 text-base-content">
            <Progress label="پاسخ‌داده‌شده" detail={`${toFa(t.inquiriesAnswered)} از ${toFa(t.inquiries)}`} value={answerRate} tone="primary" />
            <Progress label="تأیید رزروها" detail={`${toFa(t.bookingsConfirmed + t.bookingsCompleted)} از ${toFa(t.bookings)}`} value={t.bookings ? Math.round(((t.bookingsConfirmed + t.bookingsCompleted) / t.bookings) * 100) : 0} tone="secondary" />
            <Progress label="پرداخت سفارش‌ها" detail={`${toFa(t.paidOrders)} از ${toFa(t.orders)}`} value={t.orders ? Math.round((t.paidOrders / t.orders) * 100) : 0} tone="success" />
            <Link href="/admin/inquiries-monitor" className="btn btn-primary btn-soft w-full">مانیتور زنده استعلام</Link>
          </div>
        </section>
      </div>

      {/* Recent activity + Product Performance */}
      <div className="grid gap-6 xl:grid-cols-3">
        <DashboardCard title="فعالیت‌های اخیر">
          {events.length === 0 ? <p className="py-6 text-center text-sm text-base-content/70">فعالیتی ثبت نشده است.</p> : (
            <ol>
              {events.map((e) => (
                <li key={e.key} className="group flex gap-4 text-sm">
                  <time className="w-16 shrink-0 pt-0.5 text-left font-num text-base-content/75">{e.time}</time>
                  <span className="flex flex-col items-center" aria-hidden="true">
                    <span className={`my-1.5 size-3 shrink-0 rounded-full border-2 ${e.ring}`} />
                    <span className="w-0.5 grow bg-base-300 group-last:hidden" />
                  </span>
                  <Link href={e.href} className="min-w-0 flex-1 pb-6 text-base-content hover:text-primary group-last:pb-0">{e.text}</Link>
                </li>
              ))}
            </ol>
          )}
        </DashboardCard>

        <DashboardCard
          title="عملکرد آگهی‌ها"
          subtitle="پردرآمدترین اقامتگاه‌ها"
          padding={false}
          className="xl:col-span-2"
          action={<Link href="/admin/properties" className="btn btn-primary btn-soft btn-sm">همه آگهی‌ها</Link>}
        >
          <div className="overflow-x-auto px-3.5 pb-4">
            <table className="table w-full min-w-[560px] [&_:is(td,th)]:px-2.5">
              <thead><tr><th>آگهی</th><th>وضعیت</th><th>بازدید</th><th>رزرو</th><th className="text-left">درآمد</th></tr></thead>
              <tbody>
                {topListings.map((p) => {
                  const st = LISTING_STATUS[p.status] ?? { label: p.status, cls: "bg-secondary text-white" };
                  return (
                    <tr key={p.id}>
                      <td>
                        <Link href={propertyHref(p.slug)} className="flex max-w-56 items-center gap-3 text-base-content hover:text-primary">
                          {p.cover ? <Thumb src={p.cover} width={40} height={40} className="size-10 shrink-0 rounded-field" /> : <span className="grid size-10 shrink-0 place-items-center rounded-field bg-primary/12 text-primary"><Icon name="House2" size={20} /></span>}
                          <span className="truncate font-semibold">{p.title}</span>
                        </Link>
                      </td>
                      <td><span className={`inline-block rounded-full px-2.5 py-0.5 text-xs whitespace-nowrap ${st.cls}`}>{st.label}</span></td>
                      <td className="font-num">{toFa(formatNumber(p.views))}</td>
                      <td className="font-num">{toFa(p.bookings)}</td>
                      <td className="whitespace-nowrap text-left font-semibold font-num text-base-content">{formatMoney(p.revenue)}</td>
                    </tr>
                  );
                })}
                {topListings.length === 0 ? <tr><td colSpan={5} className="py-8 text-center">آگهی‌ای ثبت نشده است.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </DashboardCard>
      </div>

      {/* Needs attention */}
      <DashboardCard title="نیازمند رسیدگی" subtitle="مواردی که منتظر اقدام شما هستند">
        <div className="grid gap-x-7.5 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
          <Attention href="/admin/properties?status=pending" icon="House2" tone="warning" label="آگهی در انتظار تأیید" count={t.pending} />
          <Attention href="/admin/tickets" icon="Ticket" tone="info" label="تیکت‌های باز" count={t.openTickets} />
          <Attention href="/admin/reports" icon="Flag" tone="error" label="گزارش‌های تخلف" count={t.reports} />
          <Attention href="/admin/host-requests" icon="People" tone="success" label="درخواست میزبانی" count={t.hostRequests} />
        </div>
      </DashboardCard>

      <div id="reports" className="scroll-mt-24 pt-4">
        <Suspense key={days} fallback={<ReportsSkeleton />}><AdminReports days={days} /></Suspense>
      </div>
    </div>
  );
}

type Tone = keyof typeof TILE;
type IconName = IconProps["name"];

/** Text tones for the pattern tiles; the utility derives surface and lattice from them. */
const TILE_TEXT: Record<Tone, string> = {
  primary: "text-primary", warning: "text-warning", secondary: "text-secondary",
  error: "text-error", success: "text-success", info: "text-info",
};

function Tile({ tone, icon, label, value, href }: { tone: Tone; icon: IconName; label: string; value: number; href: string }) {
  return (
    <Link href={href} className="rounded-box bg-base-100 shadow-modernize transition hover:-translate-y-0.5">
      <span className={`tile-pattern flex h-full flex-col items-center rounded-box px-3 py-7 text-center ${TILE_TEXT[tone]}`}>
        <Icon name={icon} size={44} />
        <span className="mt-3 text-sm font-medium text-base-content/80">{label}</span>
        <span className="mt-1 text-xl font-semibold font-num text-base-content">{toFa(formatNumber(value))}</span>
      </span>
    </Link>
  );
}

function IconFigure({ icon, tone, label, value }: { icon: IconName; tone: Tone; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`grid size-10 shrink-0 place-items-center rounded-field ${TILE[tone]}`}><Icon name={icon} size={22} /></span>
      <span><span className="block text-xs text-base-content/75">{label}</span><span className="block text-base font-semibold font-num text-base-content">{value}</span></span>
    </div>
  );
}

function StatusLine({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <li className="flex items-center gap-2 text-base-content/80">
      <span className={`size-2 rounded-full ${color}`} aria-hidden="true" />{label}
      <b className="font-semibold font-num text-base-content">{toFa(formatNumber(value))}</b>
    </li>
  );
}

function Progress({ label, detail, value, tone }: { label: string; detail: string; value: number; tone: "primary" | "secondary" | "success" }) {
  const bar = { primary: "progress-primary", secondary: "progress-secondary", success: "progress-success" }[tone];
  return (
    <div>
      <div className="mb-2 flex items-end justify-between gap-3">
        <span><span className="block text-base font-semibold">{label}</span><span className="block text-xs font-num text-base-content/75">{detail}</span></span>
        <span className="rounded-field bg-base-200 px-2 py-0.5 text-xs font-semibold font-num">{toFa(value)}٪</span>
      </div>
      <progress className={`progress ${bar} h-1.5 w-full`} value={value} max={100} aria-label={label} />
    </div>
  );
}

function Attention({ href, icon, tone, label, count }: { href: string; icon: IconName; tone: Tone; label: string; count: number }) {
  return (
    <Link href={href} className="flex items-center gap-4 text-base-content hover:text-primary">
      <span className={`grid size-12 shrink-0 place-items-center rounded-field ${TILE[tone]}`}><Icon name={icon} size={24} /></span>
      <span><span className="block text-lg font-semibold font-num">{toFa(formatNumber(count))}</span><span className="block text-sm text-base-content/75">{label}</span></span>
    </Link>
  );
}

/** Latest bookings, payments, inquiries, tickets and reports in one feed. */
async function getRecentEvents() {
  const [b, o, i, tk, r] = await Promise.all([
    db.select({ id: bookings.id, name: bookings.guestName, nights: bookings.nights, at: bookings.createdAt }).from(bookings).orderBy(desc(bookings.createdAt)).limit(4),
    db.select({ id: orders.id, amount: orders.finalAmount, at: orders.createdAt }).from(orders).where(sql`${orders.status} = 'paid'`).orderBy(desc(orders.createdAt)).limit(4),
    db.select({ id: inquiries.id, name: inquiries.requesterName, guests: inquiries.guests, at: inquiries.createdAt }).from(inquiries).orderBy(desc(inquiries.createdAt)).limit(4),
    db.select({ id: tickets.id, subject: tickets.subject, at: tickets.createdAt }).from(tickets).orderBy(desc(tickets.createdAt)).limit(4),
    db.select({ id: reports.id, reason: reports.reason, at: reports.createdAt }).from(reports).orderBy(desc(reports.createdAt)).limit(4),
  ]);
  return [
    ...b.map((x) => ({ key: `b${x.id}`, at: x.at, href: "/admin/bookings", ring: "border-primary", text: `رزرو ${toFa(x.nights)} شبه توسط ${x.name}` })),
    ...o.map((x) => ({ key: `o${x.id}`, at: x.at, href: "/admin/orders", ring: "border-success", text: `پرداخت سفارش #${toFa(x.id)} به مبلغ ${formatMoney(x.amount)}` })),
    ...i.map((x) => ({ key: `i${x.id}`, at: x.at, href: "/admin/inquiries", ring: "border-secondary", text: `استعلام ${x.name} برای ${toFa(x.guests)} مهمان` })),
    ...tk.map((x) => ({ key: `t${x.id}`, at: x.at, href: "/admin/tickets", ring: "border-warning", text: `تیکت جدید: ${x.subject}` })),
    ...r.map((x) => ({ key: `r${x.id}`, at: x.at, href: "/admin/reports", ring: "border-error", text: `گزارش تخلف: ${x.reason}` })),
  ]
    .sort((x, y) => y.at.getTime() - x.at.getTime())
    .slice(0, 6)
    .map((x) => ({ ...x, time: formatJalali(x.at).split("/").slice(1).join("/") }));
}
