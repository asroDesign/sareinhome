import { Thumb } from "@/components/Thumb";
import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/db";
import { bookings, categories, inquiries, properties } from "@/db/schema";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { formatMoney, formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { getSessionUser } from "@/lib/auth";
import { PushToggle } from "@/components/PushToggle";
import { EmptyState, Panel, StatCard, StatusBadge, Table, TD, TH, TransactionRow } from "@/components/ui";
import { bookingSlices, BreakdownCard, RevenueGrowthCard, signed, WelcomeCard } from "@/components/analytics";
import IncomeTabs from "@/components/IncomeTabs";
import { getBookingStats } from "@/lib/stats";
import { growth } from "@/lib/series";
import { parsePeriod } from "@/lib/reports";
import { ReportsSkeleton } from "@/components/reports";
import HostReports from "./HostReports";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پنل میزبان", robots: { index: false } };

export default async function HostHome({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const days = parsePeriod((await searchParams).days);
  const user = (await getSessionUser())!;

  const myProps = await db
    .select({
      id: properties.id, slug: properties.slug, title: properties.title,
      cover: properties.coverImage, price: properties.dailyPrice,
      views: properties.views, commissionRate: properties.bookingCommissionRate,
    })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(and(eq(categories.dealType, "daily"), user.role === "admin" ? undefined as never : eq(properties.userId, user.id)))
    .orderBy(desc(properties.createdAt))
    .limit(500);

  const propertyIds = myProps.map((p) => p.id);
  const recentBookings = propertyIds.length
    ? await db.select().from(bookings).where(inArray(bookings.propertyId, propertyIds)).orderBy(desc(bookings.createdAt)).limit(10)
    : [];
  const openInquiries = await db.select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(6);

  const [balRow] = await db.execute<{ bal: number | null }>(sql`
    select coalesce(sum(case when kind = 'withdraw' then -amount else amount end), 0)::float8 as bal
    from wallet_transactions where user_id = ${user.id}
  `).then((r) => r.rows);
  const balance = balRow?.bal ?? 0;

  const stats = await getBookingStats(propertyIds.length ? inArray(bookings.propertyId, propertyIds) : sql`false`);
  const [prev, now] = stats.months.slice(-2);
  const income = growth(now.hostShare, prev.hostShare);
  const success = stats.count ? Math.round(((stats.confirmed + stats.completed) / stats.count) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-3">
        <WelcomeCard className="xl:col-span-2" title={`سلام ${user.name}`} action={{ href: "/host/calendar", label: "مدیریت تقویم" }}>
          این ماه {toFa(now.count)} رزرو جدید داشته‌اید و {toFa(stats.upcoming)} اقامت پیش‌رو در تقویم شماست.
        </WelcomeCard>
        <div className="grid grid-cols-2 gap-6">
          <StatCard label="سهم شما" value={formatMoney(stats.hostShare)} href="/host/wallet" icon="MoneyRecive" tone="success" delta={signed(income)} deltaUp={income >= 0} />
          <StatCard label="کیف پول" value={formatMoney(balance)} href="/host/wallet" icon="Wallet2" tone="info" caption="موجودی فعلی" />
        </div>
      </div>

      <RevenueGrowthCard
        title="درآمد اقامتگاه‌ها" money
        upLabel="سهم شما" downLabel="کمیسیون سامانه"
        data={stats.months.map((m) => ({ label: m.label, up: m.hostShare, down: m.commission }))}
        gauge={{ value: success, label: "رزرو موفق" }}
        note={`${toFa(stats.confirmed + stats.completed)} رزرو از ${toFa(stats.count)} رزرو تأیید شده است`}
        figures={[
          { icon: "MoneyRecive", tone: "primary", label: "کل رزروها", value: formatMoney(stats.total) },
          { icon: "Wallet2", tone: "info", label: "کمیسیون", value: formatMoney(stats.commission) },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <BreakdownCard
          title="وضعیت رزروها" subtitle={`${toFa(stats.nights)} شب اقامت`} total={stats.count} totalLabel="کل رزروها"
          focus={{ value: success, label: "موفق" }} slices={bookingSlices(stats)} link={{ href: "/host/bookings", label: "همه" }}
        />
        <section className="card bg-base-100 p-6">
          <IncomeTabs
            tabs={[
              { key: "share", label: "سهم شما", balanceLabel: "هفت ماه اخیر", data: stats.months.map((m) => ({ label: m.label, value: m.hostShare })), money: true },
              { key: "count", label: "رزروها", balanceLabel: "هفت ماه اخیر", data: stats.months.map((m) => ({ label: m.label, value: m.count })), money: false },
            ]}
          />
        </section>
        <Panel title="استعلام‌های اخیر" link={{ href: "/host/inquiries", label: "همه" }} className="lg:col-span-2 xl:col-span-1">
          <div className="space-y-5">
            {openInquiries.length === 0 ? <p className="py-6 text-center ds-body text-base-content/70">استعلامی برای نمایش وجود ندارد.</p> : null}
            {openInquiries.map((i) => (
              <Link key={i.id} href={`/host/inquiries/${i.id}`} className="block">
                <TransactionRow
                  icon="MessageQuestion" tone="info"
                  title={`${i.requesterName} — ${toFa(i.guests)} نفر`}
                  subtitle={`${formatJalali(i.checkIn)} تا ${formatJalali(i.checkOut)}`}
                  amount={i.budget ? formatPrice(i.budget) : "—"}
                />
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      <div id="reports" className="scroll-mt-24 pt-4">
        <Suspense key={days} fallback={<ReportsSkeleton />}><HostReports days={days} hostId={user.role === "admin" ? null : user.id} /></Suspense>
      </div>

      <Panel title="رزروهای اخیر" subtitle="آخرین درخواست‌های مهمانان" link={{ href: "/host/bookings", label: "همه رزروها" }} padding={false}>
        {recentBookings.length === 0 ? <EmptyState title="هنوز رزروی دریافت نکرده‌اید" icon="Calendar1" /> : (
          <Table head={<tr><TH>مهمان</TH><TH>ورود و خروج</TH><TH>شب</TH><TH>سهم شما</TH><TH>وضعیت</TH></tr>}>
            {recentBookings.map((b) => (
              <tr key={b.id}>
                <TD className="font-medium text-base-content">{b.guestName}</TD>
                <TD className="whitespace-nowrap font-num">{formatJalali(b.checkIn)} تا {formatJalali(b.checkOut)}</TD>
                <TD className="font-num">{toFa(b.nights)}</TD>
                <TD className="whitespace-nowrap font-num text-base-content">{formatMoney(b.hostShare)}</TD>
                <TD><StatusBadge status={b.status} /></TD>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Panel title="اقامتگاه‌های من" subtitle={`${toFa(myProps.length)} آگهی اجاره روزانه`} link={{ href: "/host/listings", label: "همه" }}>
        {myProps.length === 0 ? (
          <div className="py-6 text-center">
            <p className="ds-body text-base-content/75">هنوز اقامتگاهی ثبت نکرده‌اید.</p>
            <Link href="/submit" className="btn btn-primary mt-4">ثبت اولین اقامتگاه</Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {myProps.slice(0, 9).map((p) => (
              <Link key={p.id} href={`/host/calendar?propertyId=${p.id}`} className="group flex items-center gap-4">
                <span className="block h-16 w-20 shrink-0 overflow-hidden rounded-field bg-base-200">
                  {p.cover ? (
                    <Thumb src={p.cover} width={80} height={64} className="h-full w-full" />
                  ) : null}
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-1 ds-body text-base-content group-hover:text-primary">{p.title}</span>
                  <span className="block ds-small font-num text-base-content/70">{toFa(p.views)} بازدید{p.commissionRate ? ` • کمیسیون ${toFa(p.commissionRate)}٪` : ""}</span>
                  <span className="block ds-small font-num text-base-content">{formatPrice(p.price)} / شب</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </Panel>

      <PushToggle />
    </div>
  );
}
