"use client";

/** Charts used only by the report cards; same tokens as charts.tsx. */
import { Bar, BarChart, CartesianGrid, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AXIS_TICK, ChartLegend, ChartTooltip, GRID } from "@/components/charts";
import { CHART_COLORS } from "@/lib/chart-colors";

export type StackSeries = { key: string; name: string; color: string };

/** Sneat CRM "Overview & Sales Activity": stacked monthly columns. */
export function StackedBarChart({ data, series, height = 300 }: { data: Record<string, string | number>[]; series: StackSeries[]; height?: number }) {
  return (
    <>
      <ChartLegend className="mb-4" items={series.map((s) => ({ label: s.name, color: s.color }))} />
      <div className="overflow-x-auto">
        <div dir="ltr" className="min-w-[540px]">
          <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="7 6" stroke={GRID} vertical={false} />
              <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} dy={8} height={34} interval={0} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={34} allowDecimals={false} tickFormatter={(v: number) => v.toLocaleString("fa-IR")} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "color-mix(in srgb, var(--color-base-content) 4%, transparent)" }} />
              {series.map((s, i) => (
                <Bar key={s.key} dataKey={s.key} name={s.name} stackId="a" fill={s.color} barSize={22} stroke="var(--color-base-100)" strokeWidth={2} radius={i === series.length - 1 ? [6, 6, 0, 0] : 0} isAnimationActive={false} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
}

/** Sneat "Performance" radar. Each axis is scaled to the better of the two periods. */
export function CompareRadar({ data, height = 300 }: { data: { label: string; now: number; before: number }[]; height?: number }) {
  const scaled = data.map((d) => {
    const best = Math.max(d.now, d.before) || 1;
    return { label: d.label, now: Math.round((d.now / best) * 100), before: Math.round((d.before / best) * 100) };
  });
  return (
    <>
      <div dir="ltr">
        <ResponsiveContainer width="100%" height={height}>
          <RadarChart data={scaled} outerRadius="72%">
            <PolarGrid stroke={GRID} />
            <PolarAngleAxis dataKey="label" tick={{ ...AXIS_TICK, fontSize: 13 }} />
            <Radar name="دوره قبل (٪)" dataKey="before" stroke={CHART_COLORS.warning} strokeWidth={2} fill={CHART_COLORS.warning} fillOpacity={0.12} isAnimationActive={false} />
            <Radar name="این دوره (٪)" dataKey="now" stroke={CHART_COLORS.primary} strokeWidth={2} fill={CHART_COLORS.primary} fillOpacity={0.25} isAnimationActive={false} />
            <Tooltip content={<ChartTooltip />} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <ChartLegend className="justify-center" items={[{ label: "این دوره", color: CHART_COLORS.primary }, { label: "دوره قبل", color: CHART_COLORS.warning }]} />
    </>
  );
}
