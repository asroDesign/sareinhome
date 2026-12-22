"use client";

/**
 * Modernize-style dashboard charts (Recharts, DaisyUI-styled chrome).
 * RTL-safe: the chart canvas itself runs LTR so the time axis reads
 * chronologically, while labels/tooltips stay Persian.
 */
import { useId } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { formatNumber, formatPrice, toFa } from "@/lib/format";

export const CHART_COLORS = {
  primary: "#2e7d5b",
  info: "#4a7dd6",
  accent: "#d9a441",
  warning: "#e9a23b",
  error: "#d9534f",
  secondary: "#6b8f71",
  neutral: "#94a3b8",
};

export type SeriesPoint = { label: string; value: number; second?: number };

function ChartTooltip({ active, payload, label, money }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div dir="rtl" className="rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-xs shadow-lg">
      <div className="mb-1 font-bold text-base-content">{label}</div>
      {payload.map((p: any) => (
        <div key={String(p.dataKey)} className="flex items-center gap-2 py-0.5">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.fill }} />
          <span className="text-base-content/60">{p.name}:</span>
          <b className="font-num text-base-content">{money ? formatPrice(p.value) : formatNumber(p.value)}</b>
        </div>
      ))}
    </div>
  );
}

export function RevenueAreaChart({
  data, height = 280, money = true, name = "درآمد",
}: {
  data: SeriesPoint[];
  height?: number;
  money?: boolean;
  name?: string;
}) {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <div dir="ltr" className="w-full">
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`rev-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.35} />
              <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-base-300)" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--color-base-content)", opacity: 0.6 }} axisLine={false} tickLine={false} dy={6} />
          <YAxis tick={{ fontSize: 11, fill: "var(--color-base-content)", opacity: 0.6 }} axisLine={false} tickLine={false} width={56} tickFormatter={(v: number) => (money ? toFa(Math.round(v / 1000)) + "ه" : toFa(v))} />
          <Tooltip content={<ChartTooltip money={money} />} />
          <Area type="monotone" dataKey="value" name={name} stroke={CHART_COLORS.primary} strokeWidth={2.5} fill={`url(#rev-${gid})`} dot={false} activeDot={{ r: 4 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ActivityBarChart({
  data, height = 280, aLabel = "رزرو", bLabel = "سفارش",
}: {
  data: { label: string; a: number; b: number }[];
  height?: number;
  aLabel?: string;
  bLabel?: string;
}) {
  return (
    <div dir="ltr" className="w-full">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-base-300)" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--color-base-content)", opacity: 0.6 }} axisLine={false} tickLine={false} dy={6} />
          <YAxis tick={{ fontSize: 11, fill: "var(--color-base-content)", opacity: 0.6 }} axisLine={false} tickLine={false} width={40} tickFormatter={(v: number) => toFa(v)} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--color-base-200)" }} />
          <Legend formatter={(v: string) => <span dir="rtl" className="text-xs text-base-content/70">{v}</span>} />
          <Bar dataKey="a" name={aLabel} fill={CHART_COLORS.primary} radius={[6, 6, 0, 0]} maxBarSize={28} />
          <Bar dataKey="b" name={bLabel} fill={CHART_COLORS.info} radius={[6, 6, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusDonut({
  data, height = 260, centerLabel,
}: {
  data: { name: string; value: number; color?: string }[];
  height?: number;
  centerLabel?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const palette = [CHART_COLORS.primary, CHART_COLORS.warning, CHART_COLORS.error, CHART_COLORS.info, CHART_COLORS.neutral, CHART_COLORS.accent];
  return (
    <div>
      <div dir="ltr" className="relative w-full">
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="92%" paddingAngle={2} strokeWidth={0}>
              {data.map((d, i) => <Cell key={d.name} fill={d.color ?? palette[i % palette.length]} />)}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black text-base-content font-num">{toFa(total)}</span>
          {centerLabel ? <span className="text-[11px] text-base-content/55">{centerLabel}</span> : null}
        </div>
      </div>
      <ul className="mt-3 space-y-1.5">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: d.color ?? palette[i % palette.length] }} />
            <span className="flex-1 text-base-content/70">{d.name}</span>
            <b className="font-num text-base-content">{toFa(d.value)}</b>
            <span className="w-11 text-left text-base-content/50 font-num">{total ? toFa(Math.round((d.value / total) * 100)) : "۰"}٪</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
