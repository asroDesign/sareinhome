"use client";

import Link from "next/link";
import { useState } from "react";
import { ChartLegend, MirrorBarChart } from "@/components/charts";
import { CHART_COLORS } from "@/lib/chart-colors";
import { DashboardCard } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { formatMoney } from "@/lib/format";

export type RevenueRow = { label: string; commission: number; orders: number };

const RANGES = [
  { key: "6m", label: "۶ ماه اخیر" },
  { key: "12m", label: "۱۲ ماه اخیر" },
  { key: "14d", label: "۱۴ روز اخیر" },
] as const;

/** Modernize "Revenue Updates": mirrored bars beside a totals column. */
export default function RevenueUpdates({ months, days, className = "" }: { months: RevenueRow[]; days: RevenueRow[]; className?: string }) {
  const [range, setRange] = useState<(typeof RANGES)[number]["key"]>("6m");
  const rows = range === "14d" ? days : range === "12m" ? months : months.slice(-6);
  const commission = rows.reduce((s, r) => s + r.commission, 0);
  const orders = rows.reduce((s, r) => s + r.orders, 0);

  return (
    <DashboardCard
      title="روند درآمد"
      subtitle="کمیسیون رزرو در برابر فروش پکیج"
      className={className}
      action={
        <select aria-label="بازه زمانی" value={range} onChange={(e) => setRange(e.target.value as typeof range)} className="select select-sm w-36">
          {RANGES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
        </select>
      }
    >
      <div className="grid items-center gap-7.5 md:grid-cols-[minmax(0,1fr)_200px]">
        <div className="overflow-x-auto">
          <div className={rows.length > 6 ? "min-w-[560px]" : ""}>
            <MirrorBarChart
              money
              height={390}
              upLabel="کمیسیون رزرو"
              downLabel="فروش پکیج"
              data={rows.map((r) => ({ label: r.label, up: r.commission, down: r.orders }))}
            />
          </div>
          <ChartLegend
            className="mt-3 justify-center md:hidden"
            items={[{ label: "کمیسیون رزرو", color: CHART_COLORS.primary }, { label: "فروش پکیج", color: CHART_COLORS.secondary }]}
          />
        </div>
        <div>
          <div className="mb-7.5 flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-field bg-primary/12 text-primary"><Icon name="Chart" size={22} /></span>
            <div className="min-w-0">
              <div className="text-xl font-semibold font-num text-base-content">{formatMoney(commission + orders)}</div>
              <div className="text-sm text-base-content/75">مجموع درآمد بازه</div>
            </div>
          </div>
          <div className="space-y-5">
            <DotFigure color="bg-primary" label="کمیسیون رزرو" value={formatMoney(commission)} />
            <DotFigure color="bg-secondary" label="فروش پکیج" value={formatMoney(orders)} />
          </div>
          <Link href="/admin/accounting" className="btn btn-primary mt-7.5 w-full">مشاهده گزارش کامل</Link>
        </div>
      </div>
    </DashboardCard>
  );
}

function DotFigure({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${color}`} aria-hidden="true" />
      <div>
        <div className="text-sm text-base-content/75">{label}</div>
        <div className="text-lg font-semibold font-num text-base-content">{value}</div>
      </div>
    </div>
  );
}
