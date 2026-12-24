/**
 * Report cards shared by the admin and host dashboards, after the Sneat
 * eCommerce, Academy and CRM pages. Presentational only: data comes from
 * `@/lib/reports`.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { formatMoney, formatNumber, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { growth } from "@/lib/series";
import { propertyHref } from "@/lib/property-url";
import { PERIODS, type ListingRow, type Pair } from "@/lib/reports";
import type { IconProps } from "@/components/Icon";
import { Delta, EmptyState, IconTile, Panel, Table, TD, TH, type Tone } from "@/components/ui";
import { signed } from "@/components/analytics";
import { Thumb } from "@/components/Thumb";

type IconName = IconProps["name"];
const num = (n: number) => toFa(formatNumber(Math.round(n)));
export const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
const ratio = (part: Pair, whole: Pair): Pair => ({ now: percent(part.now, whole.now), before: percent(part.before, whole.before) });
export const pairRatio = ratio;

/** Trend against the previous period. `lowerIsBetter` flips the colour, not the arrow's meaning. */
function Trend({ value, lowerIsBetter = false, points = false }: { value: Pair; lowerIsBetter?: boolean; points?: boolean }) {
  const change = points ? value.now - value.before : growth(value.now, value.before);
  if (!points && value.before === 0 && value.now > 0) return <span className="ds-small text-base-content/60">دوره قبل: صفر</span>;
  if (change === 0) return <span className="ds-small text-base-content/60">بدون تغییر</span>;
  const text = points ? `${toFa(Math.abs(change))} واحد ${change > 0 ? "بیشتر" : "کمتر"}` : signed(change);
  if (!lowerIsBetter) return <Delta value={text} up={change > 0} />;
  return <span dir={points ? "rtl" : "ltr"} className={`ds-small font-num ${change > 0 ? "text-error" : "text-success"}`}>{text}</span>;
}

export function PeriodSwitch({ days, path }: { days: number; path: string }) {
  return (
    <nav aria-label="بازه گزارش" className="join">
      {PERIODS.map((p) => (
        <Link key={p.days} href={`${path}?days=${p.days}#reports`} scroll={false} aria-current={p.days === days ? "true" : undefined} className={`btn btn-sm join-item ${p.days === days ? "btn-primary" : "btn-soft btn-primary"}`}>{p.label}</Link>
      ))}
    </nav>
  );
}

export function ReportSection({ title, note, action, children }: { title: string; note?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="ds-title text-base-content">{title}</h2>
          {note ? <p className="ds-small text-base-content/70">{note}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export type Kpi = { label: string; icon: IconName; tone: Tone; value: Pair; unit?: "money" | "percent" | "number"; lowerIsBetter?: boolean };
const show = (value: number, unit: Kpi["unit"]) => (unit === "money" ? formatMoney(value) : unit === "percent" ? `${num(value)}٪` : num(value));

/** Sneat small statistic cards. */
export function KpiGrid({ items }: { items: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
      {items.map((k) => (
        <div key={k.label} className="card min-w-0 bg-base-100 p-5 sm:p-6">
          <IconTile icon={k.icon} tone={k.tone} />
          <p className="mt-4 ds-body text-base-content/80">{k.label}</p>
          <p className="my-1 text-xl font-medium font-num text-base-content">{show(k.value.now, k.unit)}</p>
          <Trend value={k.value} points={k.unit === "percent"} lowerIsBetter={k.lowerIsBetter} />
        </div>
      ))}
    </div>
  );
}

/** Sneat "Report" side list: icon, label, amount and trend. */
export function FigureList({ items }: { items: Kpi[] }) {
  return (
    <ul className="space-y-5">
      {items.map((k) => (
        <li key={k.label} className="flex items-center gap-4">
          <IconTile icon={k.icon} tone={k.tone} />
          <div className="min-w-0 flex-1">
            <div className="ds-small text-base-content/70">{k.label}</div>
            <div className="ds-body font-medium font-num text-base-content">{show(k.value.now, k.unit)}</div>
          </div>
          <Trend value={k.value} points={k.unit === "percent"} lowerIsBetter={k.lowerIsBetter} />
        </li>
      ))}
    </ul>
  );
}

/** Sneat "Conversion Rate": every step with its share of the first one. */
export function Funnel({ steps }: { steps: { label: string; value: Pair; tone: "primary" | "info" | "warning" | "success" }[] }) {
  const first = steps[0].value.now;
  const bar = { primary: "progress-primary", info: "progress-info", warning: "progress-warning", success: "progress-success" };
  return (
    <ol className="space-y-5">
      {steps.map((s) => (
        <li key={s.label}>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <span className="ds-body text-base-content">{s.label}</span>
            <span className="flex items-center gap-3"><Trend value={s.value} /><b className="ds-body font-medium font-num text-base-content">{num(s.value.now)}</b></span>
          </div>
          <div className="flex items-center gap-3">
            <progress className={`progress h-2 flex-1 ${bar[s.tone]}`} value={percent(s.value.now, first)} max={100} aria-label={s.label} />
            <span className="w-10 text-left ds-small font-num text-base-content/70">{toFa(percent(s.value.now, first))}٪</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Ranked horizontal bars (Sneat Academy "Topics", CRM "Sales by Countries"). */
export function RankedBars({ items, empty }: { items: { key: string | number; label: string; hint: string; value: number; display: string }[]; empty: string }) {
  if (items.length === 0) return <p className="py-8 text-center ds-body text-base-content/70">{empty}</p>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ol className="space-y-4">
      {items.map((i) => (
        <li key={i.key}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate ds-body text-base-content">{i.label}</span>
            <span className="shrink-0 ds-body font-medium font-num text-base-content">{i.display}</span>
          </div>
          <progress className="progress progress-primary my-1.5 h-1.5 w-full" value={(i.value / max) * 100} max={100} aria-label={i.label} />
          <div className="ds-small font-num text-base-content/70">{i.hint}</div>
        </li>
      ))}
    </ol>
  );
}

const WEEKDAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const SLOTS = ["۰–۴", "۴–۸", "۸–۱۲", "۱۲–۱۶", "۱۶–۲۰", "۲۰–۲۴"];

/** Sneat CRM "Sales Analytics" heatmap. */
export function Heatmap({ grid }: { grid: number[][] }) {
  const max = Math.max(...grid.flat(), 1);
  return (
    <table className="w-full table-fixed border-separate border-spacing-1 text-center">
      <thead><tr><th className="w-15 sm:w-18"><span className="sr-only">روز هفته</span></th>{SLOTS.map((s) => <th key={s} scope="col" className="whitespace-nowrap pb-1 text-[11px] font-normal sm:text-xs font-num text-base-content/70">{s}</th>)}</tr></thead>
      <tbody>
        {grid.map((row, day) => (
          <tr key={day}>
            <th scope="row" className="text-right ds-small font-normal text-base-content/80">{WEEKDAYS[day]}</th>
            {row.map((count, slot) => (
              <td key={slot} title={`${WEEKDAYS[day]} ساعت ${SLOTS[slot]}: ${toFa(count)} رزرو`} className="h-8 rounded-field text-xs font-num text-base-content" style={{ background: count ? `color-mix(in srgb, var(--color-primary) ${Math.round(12 + (count / max) * 43)}%, var(--color-base-100))` : "color-mix(in srgb, var(--color-base-content) 5%, transparent)" }}>
                {count ? num(count) : ""}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Sneat CRM "Customer Ratings". */
export function RatingCard({ report, className = "" }: { report: { stars: { star: number; count: number }[]; count: number; average: number }; className?: string }) {
  return (
    <Panel title="امتیاز مهمانان" subtitle={`${num(report.count)} نظر ثبت‌شده تا امروز`} className={className}>
      {report.count === 0 ? <p className="py-8 text-center ds-body text-base-content/70">هنوز نظری ثبت نشده است.</p> : (
        <>
          <div className="mb-5 flex items-center gap-3">
            <span className="text-4xl font-medium font-num text-base-content">{toFa(report.average.toFixed(1)).replace(".", "٫")}</span>
            <span className="ds-body text-base-content/70">از ۵</span>
          </div>
          <ul className="space-y-3">
            {report.stars.map((s) => (
              <li key={s.star} className="flex items-center gap-3 ds-small font-num text-base-content/80">
                <span className="w-12">{toFa(s.star)} ستاره</span>
                <progress className="progress progress-warning h-2 flex-1" value={percent(s.count, report.count)} max={100} aria-label={`${toFa(s.star)} ستاره`} />
                <span className="w-8 text-left">{num(s.count)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}

export function ArrivalsCard({ items, href, className = "" }: { items: { id: number; guest: string; title: string; checkIn: string; nights: number; guests: number }[]; href: string; className?: string }) {
  return (
    <Panel title="ورودهای پیش رو" subtitle="نزدیک‌ترین رزروهای تأییدشده" link={{ href, label: "همه" }} className={className}>
      {items.length === 0 ? <p className="py-8 text-center ds-body text-base-content/70">ورودی در پیش نیست.</p> : (
        <ul className="space-y-5">
          {items.map((a) => (
            <li key={a.id} className="flex items-center gap-4">
              <IconTile icon="Calendar1" tone="info" />
              <div className="min-w-0 flex-1">
                <div className="truncate ds-body text-base-content">{a.guest}</div>
                <div className="truncate ds-small text-base-content/70">{a.title}</div>
              </div>
              <div className="shrink-0 text-left ds-small font-num">
                <div className="text-base-content">{formatJalali(new Date(a.checkIn))}</div>
                <div className="text-base-content/70">{toFa(a.nights)} شب، {toFa(a.guests)} نفر</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** Listing table with the income, conversion and occupancy of each one. */
export function ListingTable({ items, moneyLabel }: { items: ListingRow[]; moneyLabel: string }) {
  if (items.length === 0) return <EmptyState title="اقامتگاهی برای گزارش وجود ندارد" icon="House2" />;
  return (
    <Table head={<tr><TH>اقامتگاه</TH><TH>بازدید</TH><TH>علاقه‌مندی</TH><TH>رزرو</TH><TH>اشغال ۳۰ شب آینده</TH><TH>امتیاز</TH><TH>{moneyLabel}</TH></tr>}>
      {items.map((p) => (
        <tr key={p.id}>
          <TD>
            <Link href={propertyHref(p.slug)} className="flex w-60 items-center gap-3 text-base-content hover:text-primary">
              {p.cover ? <Thumb src={p.cover} width={40} height={40} className="size-10 shrink-0 rounded-field" /> : <IconTile icon="House2" />}
              <span className="truncate">{p.title}</span>
            </Link>
          </TD>
          <TD className="font-num">{num(p.views)}</TD>
          <TD className="font-num">{num(p.favorites)}</TD>
          <TD className="font-num">{num(p.bookings)}</TD>
          <TD><span className="flex items-center gap-2 font-num"><progress className="progress progress-info h-2 w-20" value={p.occupancy} max={100} aria-label="ضریب اشغال" />{toFa(p.occupancy)}٪</span></TD>
          <TD className="font-num">{p.rating ? toFa(p.rating.toFixed(1)).replace(".", "٫") : "—"}</TD>
          <TD className="whitespace-nowrap font-medium font-num text-base-content">{formatMoney(p.revenue)}</TD>
        </tr>
      ))}
    </Table>
  );
}

export function ReportsSkeleton() {
  return (
    <div aria-busy="true" aria-label="در حال بارگذاری گزارش‌ها" className="space-y-6">
      <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton h-40 rounded-box" />)}</div>
      <div className="grid gap-6 xl:grid-cols-3"><div className="skeleton h-96 rounded-box xl:col-span-2" /><div className="skeleton h-96 rounded-box" /></div>
    </div>
  );
}
