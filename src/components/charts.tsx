"use client";

/**
 * Dashboard charts rebuilt from the reference templates.
 *
 * Modernize: MirrorBarChart (Revenue Updates), BreakupDonut (Yearly Breakup),
 *            Sparkline (Monthly Earnings), HighlightBarChart, MiniBarChart.
 * Sneat:     MirrorBarChart variant="sneat" (Total Revenue), GrowthRadial,
 *            RevenueAreaChart (Income), StatusDonut (Order Statistics).
 *
 * Colours are DaisyUI tokens, so a chart follows whichever theme wraps it.
 * The canvas runs LTR so time reads chronologically; labels stay Persian.
 */
import { useId } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ReferenceDot,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { CHART_COLORS } from "@/lib/chart-colors";
import { formatNumber, toFa } from "@/lib/format";


export type SeriesPoint = { label: string; value: number; second?: number };

export const AXIS_TICK = { fontSize: 12, fill: "color-mix(in srgb, var(--color-base-content) 55%, transparent)" };
export const GRID = "color-mix(in srgb, var(--color-base-content) 13%, transparent)";

/** Compact axis amount: ۱٫۲ میلیارد / ۴۵ م / ۸۰۰ ه */
function compact(v: number): string {
  const n = Math.abs(v);
  if (n >= 1e9) return `${toFa((n / 1e9).toFixed(1).replace(/\.0$/, "").replace(".", "٫"))} میلیارد`;
  if (n >= 1e6) return `${toFa(Math.round(n / 1e6))} م`;
  if (n >= 1e3) return `${toFa(Math.round(n / 1e3))} ه`;
  return toFa(Math.round(n * 10) / 10);
}

type TooltipEntry = { dataKey?: unknown; color?: string; fill?: string; name?: string; value?: number; payload?: { fill?: string } };
export function ChartTooltip({ active, payload, label, money }: { active?: boolean; payload?: TooltipEntry[]; label?: string; money?: boolean }) {
  if (!active || !payload?.length) return null;
  return (
    <div dir="rtl" className="overflow-hidden rounded-field bg-base-100 text-xs shadow-xl">
      {label ? <div className="border-b border-base-300 bg-base-200 px-3 py-1.5 text-base-content">{label}</div> : null}
      <div className="px-3 py-2">
        {payload.map((p) => (
          <div key={String(p.dataKey ?? p.name)} className="flex items-center gap-2 py-0.5">
            <span className="size-2.5 rounded-full" style={{ background: p.payload?.fill ?? p.color ?? p.fill }} />
            <span className="text-base-content/70">{p.name}:</span>
            <b className="font-num font-medium text-base-content">
              {formatNumber(Math.abs(Number(p.value ?? 0)))}{money ? " تومان" : ""}
            </b>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Legend dots used above/below the charts (Sneat 8px dot + 13px label). */
export function ChartLegend({ items, className = "" }: { items: { label: string; color: string }[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap items-center gap-x-5 gap-y-1 ds-small text-base-content/80 ${className}`}>
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: i.color }} />{i.label}</li>
      ))}
    </ul>
  );
}

/**
 * Two series mirrored around zero.
 * modernize → thin 12px bars touching at zero, 6px caps, primary/secondary.
 * sneat     → 20px pills with a gap at zero, primary/info.
 */
export function MirrorBarChart({
  data, height = 320, upLabel, downLabel, money = false, variant = "modernize",
}: {
  data: { label: string; up: number; down: number }[];
  height?: number;
  upLabel: string;
  downLabel: string;
  money?: boolean;
  variant?: "modernize" | "sneat";
}) {
  const sneat = variant === "sneat";
  const rows = data.map((d) => ({ label: d.label, up: d.up, down: -d.down }));
  const size = sneat ? 20 : 12;
  const radius = sneat ? 7 : 6;
  // Recharts draws negative bars upwards from their base, so each bar shape is
  // drawn here to get the same rounded caps on both sides of the axis.
  const shape = (side: "up" | "down") => function MirrorBar(props: unknown) {
    const { x, y, width, height: h, fill } = props as { x: number; y: number; width: number; height: number; fill: string };
    const gap = sneat ? 3 : 0;
    const len = Math.abs(h) - gap;
    if (!(len > 0)) return <g />;
    const top = side === "up" ? Math.min(y, y + h) : Math.min(y, y + h) + gap;
    const r = Math.min(radius, width / 2, len / (sneat ? 2 : 1));
    if (sneat) return <rect x={x} y={top} width={width} height={len} rx={r} fill={fill} />;
    const d = side === "up"
      ? `M${x},${top + len} v${-(len - r)} a${r},${r} 0 0 1 ${r},${-r} h${width - 2 * r} a${r},${r} 0 0 1 ${r},${r} v${len - r} z`
      : `M${x},${top} v${len - r} a${r},${r} 0 0 0 ${r},${r} h${width - 2 * r} a${r},${r} 0 0 0 ${r},${-r} v${-(len - r)} z`;
    return <path d={d} fill={fill} />;
  };
  return (
    <div dir="ltr" className="w-full">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={rows} stackOffset="sign" margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray={sneat ? "7 6" : "3 3"} stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} dy={8} height={34} interval={0} />
          <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={money ? 62 : 34} allowDecimals={false} tickFormatter={compact} />
          <Tooltip content={<ChartTooltip money={money} />} cursor={{ fill: "color-mix(in srgb, var(--color-base-content) 4%, transparent)" }} />
          <Bar dataKey="up" name={upLabel} stackId="s" fill={CHART_COLORS.primary} barSize={size} shape={shape("up")} isAnimationActive={false} />
          <Bar dataKey="down" name={downLabel} stackId="s" fill={sneat ? CHART_COLORS.info : CHART_COLORS.secondary} barSize={size} shape={shape("down")} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Modernize "Yearly Breakup": thin 100px ring without labels. */
export function BreakupDonut({ data, size = 108, money = false }: { data: { name: string; value: number; color: string }[]; size?: number; money?: boolean }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const rows = total > 0 ? data : [{ name: "بدون داده", value: 1, color: "var(--color-base-300)" }];
  return (
    <div dir="ltr" style={{ width: size, height: size }}>
      <PieChart width={size} height={size}>
        <Pie data={rows} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="74%" outerRadius="98%" startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
          {rows.map((d) => <Cell key={d.name} fill={d.color} />)}
        </Pie>
        {total > 0 ? <Tooltip content={<ChartTooltip money={money} />} /> : null}
      </PieChart>
    </div>
  );
}

/** Modernize "Employee Salary": 6-column bars, the peak in primary, the rest tinted. */
export function HighlightBarChart({ data, height = 260, name = "تعداد" }: { data: SeriesPoint[]; height?: number; name?: string }) {
  const max = Math.max(...data.map((d) => d.value), 0);
  return (
    <div dir="ltr" className="w-full">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
          <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} dy={8} height={34} interval={0} />
          <Tooltip content={<ChartTooltip />} cursor={false} />
          <Bar dataKey="value" name={name} radius={4} maxBarSize={38} minPointSize={3} isAnimationActive={false}>
            {data.map((d, i) => <Cell key={`${d.label}-${i}`} fill={d.value === max && max > 0 ? CHART_COLORS.primary : "color-mix(in srgb, var(--color-primary) 12%, var(--color-base-100))"} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Modernize "Projects": bare thin bars. */
export function MiniBarChart({ data, height = 80, name = "تعداد" }: { data: SeriesPoint[]; height?: number; name?: string }) {
  return (
    <div dir="ltr" className="w-full">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <Tooltip content={<ChartTooltip />} cursor={false} labelFormatter={undefined} />
          <XAxis dataKey="label" hide />
          <Bar dataKey="value" name={name} fill={CHART_COLORS.primary} radius={3} barSize={6} minPointSize={2} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Borderless sparkline.
 * area → Modernize "Monthly Earnings" (2px stroke, flat 5–10% fill, full bleed)
 * line → Sneat "Profile Report" (5px stroke with a soft drop shadow)
 */
export function Sparkline({
  data, height = 60, color = "var(--color-secondary)", variant = "area", name = "مقدار", money = false,
}: {
  data: SeriesPoint[];
  height?: number;
  color?: string;
  variant?: "area" | "line";
  name?: string;
  money?: boolean;
}) {
  const line = variant === "line";
  return (
    <div dir="ltr" className="w-full" style={line ? { filter: `drop-shadow(0 8px 4px color-mix(in srgb, ${color} 25%, transparent))` } : undefined}>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 6, right: line ? 6 : 0, left: line ? 6 : 0, bottom: line ? 6 : 0 }}>
          <XAxis dataKey="label" hide />
          <Tooltip content={<ChartTooltip money={money} />} cursor={false} />
          <Area type="monotone" dataKey="value" name={name} stroke={color} strokeWidth={line ? 5 : 2} strokeLinecap="round" fill={color} fillOpacity={line ? 0 : 0.08} dot={false} activeDot={{ r: 4, stroke: "var(--color-base-100)" }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Sneat "Income": 3px smooth line, fading fill, dashed grid, ring on the last point. */
export function RevenueAreaChart({
  data, height = 230, money = true, name = "درآمد", yAxis = false,
}: {
  data: SeriesPoint[];
  height?: number;
  money?: boolean;
  name?: string;
  yAxis?: boolean;
}) {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const last = data[data.length - 1];
  return (
    <div dir="ltr" className="w-full">
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 10, right: 14, left: yAxis ? 0 : 14, bottom: 0 }}>
          <defs>
            <linearGradient id={`rev-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.35} />
              <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="8 7" stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} dy={8} height={34} interval="preserveStartEnd" />
          <YAxis hide={!yAxis} tick={AXIS_TICK} axisLine={false} tickLine={false} width={62} allowDecimals={false} tickFormatter={compact} />
          <Tooltip content={<ChartTooltip money={money} />} cursor={{ stroke: GRID }} />
          <Area type="monotone" dataKey="value" name={name} stroke={CHART_COLORS.primary} strokeWidth={3} fill={`url(#rev-${gid})`} dot={false} activeDot={{ r: 5, strokeWidth: 3, stroke: CHART_COLORS.primary, fill: "var(--color-base-100)" }} isAnimationActive={false} />
          {last ? <ReferenceDot x={last.label} y={last.value} r={6} fill="var(--color-base-100)" stroke={CHART_COLORS.primary} strokeWidth={4} /> : null}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Sneat "Order Statistics": 110px segmented ring with rounded gaps and a centre label. */
export function StatusDonut({
  data, size = 124, centerLabel, centerValue, legend = true,
}: {
  data: { name: string; value: number; color?: string }[];
  size?: number;
  centerLabel?: string;
  centerValue?: string;
  legend?: boolean;
}) {
  const palette = [CHART_COLORS.primary, CHART_COLORS.success, CHART_COLORS.info, CHART_COLORS.warning, CHART_COLORS.secondary, CHART_COLORS.error];
  const total = data.reduce((s, d) => s + d.value, 0);
  const visible = data.filter((d) => d.value > 0);
  const ring = visible.length ? visible : [{ name: "بدون داده", value: 1, color: "var(--color-base-300)" }];
  const color = (name: string, fallback: string) => data.find((d) => d.name === name)?.color ?? palette[data.findIndex((d) => d.name === name) % palette.length] ?? fallback;
  const chart = (
    <div dir="ltr" className="relative shrink-0" style={{ width: size, height: size }}>
      <PieChart width={size} height={size}>
        <Pie data={ring} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="76%" outerRadius="96%" paddingAngle={ring.length > 1 ? 4 : 0} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
          {ring.map((d) => <Cell key={d.name} fill={color(d.name, "var(--color-base-300)")} />)}
        </Pie>
        {total > 0 ? <Tooltip content={<ChartTooltip />} wrapperStyle={{ zIndex: 10 }} /> : null}
      </PieChart>
      <div dir="rtl" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-medium leading-tight font-num text-base-content">{centerValue ?? toFa(total)}</span>
        {centerLabel ? <span className="ds-small text-base-content/70">{centerLabel}</span> : null}
      </div>
    </div>
  );
  if (!legend) return chart;
  return (
    <div className="flex flex-col items-center gap-6">
      {chart}
      <ul className="w-full space-y-3">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-2.5 ds-body">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: color(d.name, "") }} />
            <span className="flex-1 text-base-content/80">{d.name}</span>
            <span className="font-num text-base-content">{toFa(d.value)}</span>
            <span className="w-11 text-left ds-small font-num text-base-content/55">{total ? toFa(Math.round((d.value / total) * 100)) : "۰"}٪</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Sneat "Growth": 270° dashed gauge with a fading stroke. */
export function GrowthRadial({ value, label = "رشد", size = 176 }: { value: number; label?: string; size?: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const c = 80;
  const r = 62;
  const start = -140;
  const ticks = 45;
  const on = Math.round((pct / 100) * ticks);
  const at = (deg: number, radius: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [(c + radius * Math.cos(a)).toFixed(2), (c + radius * Math.sin(a)).toFixed(2)];
  };
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${toFa(pct)} درصد`}>
      <svg viewBox="0 0 160 160" className="size-full" aria-hidden="true">
        {Array.from({ length: ticks }, (_, i) => {
          const deg = start + (i * 280) / (ticks - 1);
          const [x1, y1] = at(deg, r - 7);
          const [x2, y2] = at(deg, r + 7);
          return (
            <line
              key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={4.4}
              stroke={i < on ? "var(--color-primary)" : "var(--color-base-300)"}
              strokeOpacity={i < on ? 0.5 + 0.5 * (i / ticks) : 0.7}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-medium leading-tight font-num text-base-content">{toFa(pct)}٪</span>
        <span className="ds-body text-base-content/75">{label}</span>
      </div>
    </div>
  );
}
