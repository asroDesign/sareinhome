/**
 * Sneat "Dashboards / Analytics" widgets, plus the booking and inquiry
 * sections assembled from them. Presentational: data comes in as props.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { type IconProps } from "@/components/Icon";
import { Delta, IconTile, Panel, StatCard, TransactionRow, type Tone } from "@/components/ui";
import { ChartLegend, GrowthRadial, MirrorBarChart, Sparkline, StatusDonut } from "@/components/charts";
import IncomeTabs from "@/components/IncomeTabs";
import { CHART_COLORS } from "@/lib/chart-colors";
import { formatNumber, formatMoney, toFa } from "@/lib/format";
import { growth } from "@/lib/series";
import type { BookingStats, InquiryStats } from "@/lib/stats";

type IconName = IconProps["name"];
const num = (n: number) => toFa(formatNumber(n));
const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);
export const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${toFa(Math.abs(n))}٪`;

/** Sneat "Congratulations" card: primary title, copy, small outline button, illustration. */
export function WelcomeCard({ title, children, action, className = "" }: {
  title: string; children: ReactNode; action: { href: string; label: string }; className?: string;
}) {
  return (
    <section className={`card flex-row items-end justify-between overflow-hidden bg-base-100 ${className}`}>
      <div className="self-start p-6">
        <h1 className="ds-title mb-3 text-primary">{title}</h1>
        <div className="mb-6 max-w-md ds-body text-base-content/80">{children}</div>
        <Link href={action.href} className="btn btn-primary btn-outline btn-sm">{action.label}</Link>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/illustrations/man-with-laptop.png" alt="" width={214} height={175} className="hidden h-[175px] w-auto shrink-0 -scale-x-100 pe-6 sm:block" />
    </section>
  );
}

type Figure = { icon: IconName; tone: Tone; label: string; value: string };

/** Sneat "Total Revenue": mirrored pills on one side, growth gauge on the other. */
export function RevenueGrowthCard({ title, upLabel, downLabel, data, money, gauge, note, figures, className = "" }: {
  title: string; upLabel: string; downLabel: string; money?: boolean;
  data: { label: string; up: number; down: number }[];
  gauge: { value: number; label: string }; note: string; figures: Figure[]; className?: string;
}) {
  return (
    <section className={`card min-w-0 bg-base-100 lg:grid lg:grid-cols-3 ${className}`}>
      <div className="min-w-0 p-6 lg:col-span-2">
        <h2 className="ds-title mb-5 text-base-content">{title}</h2>
        <ChartLegend className="mb-4" items={[{ label: upLabel, color: CHART_COLORS.primary }, { label: downLabel, color: CHART_COLORS.info }]} />
        <MirrorBarChart variant="sneat" height={290} money={money} data={data} upLabel={upLabel} downLabel={downLabel} />
      </div>
      <div className="flex flex-col items-center justify-center gap-5 border-t border-base-300 p-6 lg:border-s lg:border-t-0">
        <GrowthRadial value={gauge.value} label={gauge.label} />
        <p className="text-center ds-body text-base-content/85">{note}</p>
        <div className="flex flex-wrap justify-center gap-x-8 gap-y-4">
          {figures.map((f) => (
            <div key={f.label} className="flex items-center gap-3">
              <IconTile icon={f.icon} tone={f.tone} />
              <span><span className="block ds-small text-base-content/75">{f.label}</span><span className="block ds-body font-num text-base-content">{f.value}</span></span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Sneat "Profile Report": title, tinted badge, trend, value and a thick line. */
export function ReportCard({ title, badge, change, value, data, name, money, className = "" }: {
  title: string; badge: string; change: number; value: string; name: string; money?: boolean;
  data: { label: string; value: number }[]; className?: string;
}) {
  return (
    <section className={`card min-w-0 flex-row items-center justify-between gap-6 bg-base-100 p-6 ${className}`}>
      <div className="flex shrink-0 flex-col items-start self-stretch">
        <h2 className="ds-title text-base-content">{title}</h2>
        <span className="badge badge-soft badge-warning mt-1">{badge}</span>
        <div className="mt-auto pt-6">
          <Delta value={signed(change)} up={change >= 0} />
          <div className="ds-display font-num text-base-content">{value}</div>
        </div>
      </div>
      <div className="w-full min-w-0 max-w-64"><Sparkline variant="line" height={96} color="var(--color-warning)" data={data} name={name} money={money} /></div>
    </section>
  );
}

type Slice = { name: string; value: number; color: string; icon: IconName; tone: Tone; hint: string };

/** Sneat "Order Statistics": total beside a segmented ring, then the category list. */
export function BreakdownCard({ title, subtitle, total, totalLabel, focus, slices, link, className = "" }: {
  title: string; subtitle: string; total: number; totalLabel: string; focus: { value: number; label: string };
  slices: Slice[]; link?: { href: string; label: string }; className?: string;
}) {
  return (
    <Panel title={title} subtitle={subtitle} link={link} className={className}>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <div className="text-3xl font-medium leading-tight font-num text-base-content">{num(total)}</div>
          <div className="ds-small text-base-content/75">{totalLabel}</div>
        </div>
        <StatusDonut legend={false} centerValue={`${toFa(focus.value)}٪`} centerLabel={focus.label} data={slices} />
      </div>
      <div className="space-y-5">
        {slices.map((s) => <TransactionRow key={s.name} titleFirst icon={s.icon} tone={s.tone} title={s.name} subtitle={s.hint} amount={num(s.value)} />)}
      </div>
    </Panel>
  );
}

export function bookingSlices(s: BookingStats): Slice[] {
  return [
    { name: "تأیید شده", value: s.confirmed, color: CHART_COLORS.primary, icon: "TickCircle", tone: "primary", hint: "آماده پذیرش مهمان" },
    { name: "تکمیل شده", value: s.completed, color: CHART_COLORS.success, icon: "Calendar1", tone: "success", hint: "اقامت پایان‌یافته" },
    { name: "در انتظار", value: s.pending, color: CHART_COLORS.warning, icon: "Clock", tone: "warning", hint: "منتظر تأیید یا پرداخت" },
    { name: "لغو شده", value: s.cancelled, color: CHART_COLORS.error, icon: "CloseCircle", tone: "error", hint: "بدون احتساب در درآمد" },
  ];
}

export function inquirySlices(s: InquiryStats): Slice[] {
  return [
    { name: "در جریان", value: s.open, color: CHART_COLORS.primary, icon: "Clock", tone: "primary", hint: "مهلت پاسخ باز است" },
    { name: "نهایی شده", value: s.completed, color: CHART_COLORS.success, icon: "TickCircle", tone: "success", hint: "به نتیجه رسیده" },
    { name: "پایان مهلت", value: s.expired, color: CHART_COLORS.secondary, icon: "CloseCircle", tone: "secondary", hint: "زمان پاسخ تمام شده" },
  ];
}

/** Whose money the booking section talks about. */
type Perspective = "platform" | "host" | "guest";
const MONEY: Record<Perspective, { key: "total" | "commission" | "hostShare"; label: string }> = {
  platform: { key: "commission", label: "کمیسیون سامانه" },
  host: { key: "hostShare", label: "سهم شما" },
  guest: { key: "total", label: "هزینه اقامت" },
};

export function BookingAnalytics({ stats: s, perspective }: { stats: BookingStats; perspective: Perspective }) {
  const money = MONEY[perspective];
  const [prev, now] = s.months.slice(-2);
  const moneyChange = growth(now[money.key], prev[money.key]);
  const countChange = growth(now.count, prev.count);
  const success = pct(s.confirmed + s.completed, s.count);
  const series = s.months.map((m) => ({ label: m.label, value: m[money.key] }));

  return (
    <div className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="کل رزروها" value={num(s.count)} icon="Calendar1" tone="primary" delta={signed(countChange)} deltaUp={countChange >= 0} caption="نسبت به ماه قبل" />
        <StatCard label={money.label} value={formatMoney(s[money.key])} icon="Wallet2" tone="success" delta={signed(moneyChange)} deltaUp={moneyChange >= 0} caption="نسبت به ماه قبل" />
        <StatCard label="رزروهای پیش‌رو" value={num(s.upcoming)} icon="Clock" tone="info" caption={`${num(s.ongoing)} اقامت در جریان`} />
        <StatCard label="مجموع شب‌ها" value={num(s.nights)} icon="Moon" tone="warning" caption={`${num(s.cancelled)} رزرو لغو شده`} />
      </div>
      {perspective === "guest" ? null : (
        <>
          <RevenueGrowthCard
            title="روند رزروها"
            upLabel="رزرو ثبت‌شده" downLabel="لغو شده"
            data={s.months.map((m) => ({ label: m.label, up: m.count - m.cancelled, down: m.cancelled }))}
            gauge={{ value: success, label: "موفق" }}
            note={`${num(s.confirmed + s.completed)} رزرو از ${num(s.count)} رزرو تأیید شده است`}
            figures={[
              { icon: "MoneyRecive", tone: "primary", label: "مجموع رزروها", value: formatMoney(s.total) },
              { icon: "Wallet2", tone: "info", label: perspective === "host" ? "کمیسیون" : "سهم میزبان‌ها", value: formatMoney(perspective === "host" ? s.commission : s.hostShare) },
            ]}
          />
          <div className="grid gap-6 lg:grid-cols-2">
            <BreakdownCard title="وضعیت رزروها" subtitle={`${num(s.count)} رزرو ثبت‌شده`} total={s.count} totalLabel="کل رزروها" focus={{ value: success, label: "موفق" }} slices={bookingSlices(s)} />
            <section className="card bg-base-100 p-6">
              <IncomeTabs
                tabs={[
                  { key: "money", label: money.label, balanceLabel: "هفت ماه اخیر", data: series, money: true },
                  { key: "total", label: "کل مبلغ", balanceLabel: "هفت ماه اخیر", data: s.months.map((m) => ({ label: m.label, value: m.total })), money: true },
                  { key: "count", label: "تعداد", balanceLabel: "هفت ماه اخیر", data: s.months.map((m) => ({ label: m.label, value: m.count })), money: false },
                ]}
              />
            </section>
          </div>
        </>
      )}
    </div>
  );
}

export function InquiryAnalytics({ stats: s, compact = false }: { stats: InquiryStats; compact?: boolean }) {
  const [prev, now] = s.months.slice(-2);
  const change = growth(now.count, prev.count);
  const rate = pct(s.answered, s.count);
  return (
    <div className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="کل استعلام‌ها" value={num(s.count)} icon="MessageQuestion" tone="primary" delta={signed(change)} deltaUp={change >= 0} caption="نسبت به ماه قبل" />
        <StatCard label="در جریان" value={num(s.open)} icon="Clock" tone="info" caption="مهلت پاسخ باز است" />
        <StatCard label="پیشنهادهای میزبان" value={num(s.offers)} icon="Send2" tone="success" caption={`${toFa(rate)}٪ استعلام‌ها پاسخ گرفته‌اند`} />
        <StatCard label="میانگین پیشنهاد" value={s.offers ? formatMoney(s.avgOffer) : "—"} icon="MoneyRecive" tone="warning" caption="برای هر شب" />
      </div>
      {compact ? null : (
        <div className="grid gap-6 xl:grid-cols-3">
          <RevenueGrowthCard
            className="xl:col-span-2"
            title="روند استعلام‌ها"
            upLabel="پاسخ گرفته" downLabel="بدون پاسخ"
            data={s.months.map((m) => ({ label: m.label, up: m.answered, down: m.count - m.answered }))}
            gauge={{ value: rate, label: "پاسخ" }}
            note={`${num(s.answered)} استعلام از ${num(s.count)} استعلام پاسخ گرفته است`}
            figures={[
              { icon: "Notification", tone: "primary", label: "اعلان به میزبان", value: num(s.notified) },
              { icon: "People", tone: "info", label: "مجموع مهمان", value: num(s.guests) },
            ]}
          />
          <BreakdownCard title="وضعیت استعلام‌ها" subtitle={`${num(s.count)} استعلام ثبت‌شده`} total={s.count} totalLabel="کل استعلام‌ها" focus={{ value: rate, label: "پاسخ" }} slices={inquirySlices(s)} />
        </div>
      )}
    </div>
  );
}
