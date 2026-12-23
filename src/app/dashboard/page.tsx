import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/db";
import { bookings, inquiries, properties } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatMoney, formatNumber, formatPrice, toFa } from "@/lib/format";
import { getSessionUser } from "@/lib/auth";
import { formatJalali } from "@/lib/jalali";
import { propertyHref } from "@/lib/property-url";
import { Panel, StatCard, StatusBadge, ShortcutRow, Table, TH, TD, EmptyState } from "@/components/ui";
import { BreakdownCard, inquirySlices, ReportCard, WelcomeCard } from "@/components/analytics";
import { getBookingStats, getInquiryStats } from "@/lib/stats";
import { growth } from "@/lib/series";
import { CHART_COLORS } from "@/lib/chart-colors";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پنل کاربری", robots: { index: false } };

export default async function DashboardHome() {
  const user = (await getSessionUser())!;
  const [myProps, [totals], bookingStats, inquiryStats] = await Promise.all([
    db.select().from(properties).where(eq(properties.userId, user.id)).orderBy(desc(properties.createdAt)).limit(6),
    db.select({
      count: sql<number>`count(*)::int`,
      views: sql<number>`coalesce(sum(${properties.views}), 0)::int`,
      favorites: sql<number>`coalesce(sum(${properties.favoritesCount}), 0)::int`,
      published: sql<number>`count(*) filter (where ${properties.status} = 'published')::int`,
      pending: sql<number>`count(*) filter (where ${properties.status} = 'pending')::int`,
      archived: sql<number>`count(*) filter (where ${properties.status} = 'archived')::int`,
      rejected: sql<number>`count(*) filter (where ${properties.status} = 'rejected')::int`,
    }).from(properties).where(eq(properties.userId, user.id)),
    getBookingStats(eq(bookings.guestPhone, user.phone)),
    getInquiryStats(eq(inquiries.requesterPhone, user.phone)),
  ]);
  const [prev, now] = bookingStats.months.slice(-2);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-3">
        <WelcomeCard className="xl:col-span-2" title={`خوش آمدید، ${user.name}`} action={{ href: "/submit", label: "ثبت آگهی جدید" }}>
          {totals.count
            ? <>{toFa(totals.published)} آگهی منتشرشده دارید که تا امروز {toFa(formatNumber(totals.views))} بار دیده شده‌اند.</>
            : <>هنوز آگهی‌ای ثبت نکرده‌اید. اولین ملک خود را رایگان معرفی کنید.</>}
        </WelcomeCard>
        <div className="grid grid-cols-2 gap-6">
          <StatCard label="آگهی‌های شما" value={toFa(totals.count)} caption={`${toFa(totals.pending)} در انتظار بررسی`} href="/dashboard/listings" icon="House2" tone="success" />
          <StatCard label="بازدید" value={toFa(formatNumber(totals.views))} caption="مجموع آگهی‌ها" href="/dashboard/listings" icon="Eye" tone="info" />
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="رزروهای من" value={toFa(bookingStats.count)} caption={`${toFa(bookingStats.upcoming)} سفر پیش‌رو`} href="/dashboard/bookings" icon="Calendar1" tone="primary" />
        <StatCard label="ذخیره‌شده" value={toFa(formatNumber(totals.favorites))} caption="توسط کاربران دیگر" href="/dashboard/favorites" icon="Heart" tone="error" />
        <ReportCard
          className="sm:col-span-2" title="هزینه اقامت" badge="هفت ماه اخیر" money name="هزینه"
          change={growth(now.total, prev.total)}
          value={formatMoney(bookingStats.months.reduce((s, m) => s + m.total, 0))}
          data={bookingStats.months.map((m) => ({ label: m.label, value: m.total }))}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <BreakdownCard
          title="وضعیت آگهی‌ها" subtitle={`${toFa(totals.count)} آگهی ثبت‌شده`}
          total={totals.count} totalLabel="کل آگهی‌ها"
          focus={{ value: totals.count ? Math.round((totals.published / totals.count) * 100) : 0, label: "منتشرشده" }}
          slices={[
            { name: "منتشر شده", value: totals.published, color: CHART_COLORS.primary, icon: "TickCircle", tone: "primary", hint: "قابل مشاهده برای همه" },
            { name: "در انتظار", value: totals.pending, color: CHART_COLORS.warning, icon: "Clock", tone: "warning", hint: "در صف بررسی" },
            { name: "آرشیو", value: totals.archived, color: CHART_COLORS.secondary, icon: "Folder2", tone: "secondary", hint: "خارج از نمایش" },
            { name: "رد شده", value: totals.rejected, color: CHART_COLORS.error, icon: "CloseCircle", tone: "error", hint: "نیازمند ویرایش" },
          ]}
        />
        <BreakdownCard
          title="استعلام‌های من" subtitle={`${toFa(inquiryStats.offers)} پیشنهاد دریافتی`}
          total={inquiryStats.count} totalLabel="کل استعلام‌ها"
          focus={{ value: inquiryStats.count ? Math.round((inquiryStats.answered / inquiryStats.count) * 100) : 0, label: "پاسخ" }}
          slices={inquirySlices(inquiryStats)} link={{ href: "/dashboard/inquiries", label: "همه" }}
        />
        <Panel title="دسترسی سریع" className="lg:col-span-2 xl:col-span-1">
          <div className="space-y-5">
            <ShortcutRow href="/dashboard/bookings" icon="Calendar1" tone="primary" title="رزروهای من" hint="پیگیری وضعیت اقامت" />
            <ShortcutRow href="/dashboard/wallet" icon="Wallet2" tone="success" title="کیف پول" hint="تراکنش‌ها و موجودی" />
            <ShortcutRow href="/dashboard/chats" icon="Messages2" tone="info" title="گفت‌وگوها" hint="پیام مالکان و متقاضیان" />
            <ShortcutRow href="/dashboard/settings" icon="Setting2" tone="secondary" title="تنظیمات حساب" hint="اطلاعات و امنیت حساب" />
            {user.role === "user" ? <ShortcutRow href="/host/request" icon="House2" tone="warning" title="میزبان شوید" hint="اقامتگاه روزانه خود را اجاره دهید" /> : null}
          </div>
        </Panel>
      </div>

      <Panel title="آگهی‌های من" subtitle="آخرین آگهی‌های ثبت‌شده" link={{ href: "/dashboard/listings", label: "همه آگهی‌ها" }} padding={false}>
        {myProps.length === 0 ? (
          <EmptyState title="هنوز آگهی‌ای ثبت نکرده‌اید" description="با ثبت آگهی، ملک خود را در معرض دید متقاضیان قرار دهید." action={{ href: "/submit", label: "شروع ثبت آگهی" }} />
        ) : (
          <Table head={<tr>{["عنوان", "قیمت", "وضعیت", "اعتبار تا", "بازدید"].map((label) => <TH key={label}>{label}</TH>)}</tr>}>
            {myProps.map((p) => (
              <tr key={p.id}>
                <TD className="max-w-80"><Link href={propertyHref(p.slug)} className="line-clamp-1 font-medium text-base-content hover:text-primary">{p.title}</Link></TD>
                <TD className="whitespace-nowrap font-num text-base-content">{formatPrice(p.price)}</TD>
                <TD><StatusBadge status={p.status} /></TD>
                <TD className="whitespace-nowrap font-num">{p.expiresAt ? formatJalali(p.expiresAt) : "—"}</TD>
                <TD className="font-num">{toFa(formatNumber(p.views))}</TD>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  );
}
