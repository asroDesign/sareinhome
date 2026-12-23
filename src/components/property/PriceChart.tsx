import { formatMoney, toFa, formatPrice } from "@/lib/format";
import { formatJalaliMonthKey } from "@/lib/jalali";
export function PriceChart({ data }: { data: Array<{ monthKey: string; avgPricePerMeter: number; minPricePerMeter: number; maxPricePerMeter: number }> }) {
  if (data.length === 0) return null;
  // Sort chronologically by monthKey (YYYY-MM)
  const sorted = [...data].sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  const values = sorted.map((d) => d.avgPricePerMeter);
  const maxAvg = Math.max(...values);
  const minAvg = Math.min(...values);
  // Use a padded scale so tiny differences become visible.
  const pad = Math.max((maxAvg - minAvg) * 0.15, 1);
  const scaleMin = Math.max(0, minAvg - pad);
  const scaleMax = maxAvg + pad;
  const scaleRange = scaleMax - scaleMin || 1;

  const currentAvg = sorted[sorted.length - 1]?.avgPricePerMeter ?? 0;
  const prevAvg = sorted[sorted.length - 2]?.avgPricePerMeter ?? currentAvg;
  const trend = prevAvg > 0 ? Math.round(((currentAvg - prevAvg) / prevAvg) * 1000) / 10 : 0;
  const totalAvg = Math.round(values.reduce((s, v) => s + v, 0) / values.length);
  const overallMin = Math.min(...sorted.map((d) => d.minPricePerMeter));
  const overallMax = Math.max(...sorted.map((d) => d.maxPricePerMeter));

  // Build an SVG line-chart with points (more useful than bar chart for trend viz).
  const W = 600, H = 200, PAD = 24;
  const chartW = W - PAD * 2, chartH = H - PAD * 2;
  const xStep = sorted.length > 1 ? chartW / (sorted.length - 1) : 0;
  const points = sorted.map((d, i) => {
    const x = PAD + i * xStep;
    const y = PAD + chartH - ((d.avgPricePerMeter - scaleMin) / scaleRange) * chartH;
    return { x, y, ...d };
  });
  const linePath = points.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${PAD + chartH} L ${PAD} ${PAD + chartH} Z`;

  return (
    <div className="rounded-box shadow-md bg-base-100 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-lg font-medium text-base-content">نمودار قیمت منطقه</div>
          <div className="text-xs text-base-content/60">میانگین قیمت هر متر مربع در {toFa(sorted.length)} ماه گذشته</div>
        </div>
        <div className={`rounded-full px-3 py-1 text-xs font-medium ${trend >= 0 ? "bg-primary/10 text-primary" : "bg-error/10 text-error"}`}>
          {trend >= 0 ? "↑" : "↓"} {toFa(Math.abs(trend))}٪ نسبت به ماه قبل
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[500px] w-full" style={{ height: 220 }}>
          <defs>
            <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-success)" stopOpacity="0.25" />
              <stop offset="100%" stopColor="var(--color-success)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Y-axis gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => {
            const y = PAD + chartH * frac;
            return (
              <g key={i}>
                <line x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="var(--color-base-200)" strokeWidth="1" />
              </g>
            );
          })}
          {/* Area */}
          <path d={areaPath} fill="url(#chartFill)" />
          {/* Line */}
          <path d={linePath} fill="none" stroke="var(--color-primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Points */}
          {points.map((p, i) => (
            <g key={i} className="group cursor-pointer">
              <circle cx={p.x} cy={p.y} r={4} fill="white" stroke="var(--color-primary)" strokeWidth="2" />
              <circle cx={p.x} cy={p.y} r={14} fill="transparent" />
              <title>{`${formatJalaliMonthKey(p.monthKey)} — ${formatPrice(p.avgPricePerMeter)}`}</title>
            </g>
          ))}
          {/* X-axis labels */}
          {points.map((p, i) => {
            if (i % Math.ceil(points.length / 6) !== 0 && i !== points.length - 1) return null;
            const label = formatJalaliMonthKey(p.monthKey).split(" ")[0];
            return (
              <text key={i} x={p.x} y={H - 6} textAnchor="middle" fontSize="9" fill="var(--color-base-content)" opacity="0.6" fontFamily="inherit">{label}</text>
            );
          })}
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-center text-xs md:grid-cols-4">
        <Stat label="ماه جاری" value={formatPrice(currentAvg)} color="text-primary" />
        <Stat label="میانگین ۱۲ ماه" value={formatMoney(totalAvg)} color="text-base-content" />
        <Stat label="کمترین" value={formatPrice(overallMin)} color="text-error" />
        <Stat label="بیشترین" value={formatPrice(overallMax)} color="text-info" />
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-field bg-base-200/60 p-3">
      <div className="text-2xs text-base-content/60">{label}</div>
      <div className={`mt-1 text-sm font-medium ${color} font-num`}>{value}</div>
    </div>
  );
}
