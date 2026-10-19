import { Icon } from "@/components/Icon";
import { toFa, formatPrice } from "@/lib/format";
export function SmartPrice({
  currentPrice,
  suggestedTotal,
  suggestedPerMeter,
  minPerMeter,
  maxPerMeter,
  samples,
  area,
  manualOverride,
}: {
  currentPrice: number | null;
  suggestedTotal: number | null;
  suggestedPerMeter: number | null;
  minPerMeter: number | null;
  maxPerMeter: number | null;
  samples: number;
  area: number | null;
  manualOverride: boolean;
}) {
  if (!suggestedTotal || !currentPrice || !area) return null;
  const diff = currentPrice - suggestedTotal;
  const percent = Math.round((diff / suggestedTotal) * 100);
  const isGood = Math.abs(percent) <= 10;
  const isCheap = percent < -10;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="mb-1 flex items-center gap-2">
        <h2 className="text-lg font-bold text-slate-900">ارزیابی هوشمند قیمت</h2>
        {manualOverride ? (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">تنظیم دستی توسط مدیر</span>
        ) : (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            بر پایه {toFa(samples)} آگهی مشابه
          </span>
        )}
      </div>
      <p className="text-xs text-slate-500">قیمت پیشنهادی سیستم بر اساس آگهی‌های مشابه در همین منطقه.</p>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <PriceBox label="قیمت آگهی" value={formatPrice(currentPrice)} color="from-slate-100 to-slate-50 text-slate-800" />
        <PriceBox label="قیمت پیشنهادی سیستم" value={formatPrice(suggestedTotal)} color="from-emerald-50 to-teal-50 text-emerald-700" strong />
        <PriceBox
          label="اختلاف با میانگین"
          value={`${percent >= 0 ? "+" : ""}${toFa(percent)}٪`}
          color={isGood ? "from-emerald-50 to-teal-50 text-emerald-700" : isCheap ? "from-emerald-50 to-emerald-100 text-emerald-800" : "from-rose-50 to-orange-50 text-rose-700"}
        />
      </div>
      {suggestedPerMeter && minPerMeter && maxPerMeter ? (
        <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
          محدوده قیمت هر متر مربع در آگهی‌های مشابه: از{" "}
          <span className="font-bold text-slate-800 font-num">{formatPrice(minPerMeter)}</span> تا{" "}
          <span className="font-bold text-slate-800 font-num">{formatPrice(maxPerMeter)}</span> — میانگین{" "}
          <span className="font-bold text-emerald-700 font-num">{formatPrice(suggestedPerMeter)}</span>
        </div>
      ) : null}
      <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
        <Icon name="Messages2" size={18} />
        <span>
          {isCheap
            ? "این آگهی زیر میانگین بازار قیمت خورده — فرصت مناسب برای خرید."
            : isGood
              ? "قیمت این آگهی نزدیک به میانگین بازار است — قیمت‌گذاری منصفانه."
              : "قیمت این آگهی بالاتر از میانگین بازار است — احتمال قابل مذاکره بودن."}
        </span>
      </div>
    </div>
  );
}

function PriceBox({ label, value, color, strong }: { label: string; value: string; color: string; strong?: boolean }) {
  return (
    <div className={`rounded-xl bg-gradient-to-br p-4 text-center ${color}`}>
      <div className="text-[11px] opacity-80">{label}</div>
      <div className={`mt-1 font-num ${strong ? "text-lg font-extrabold" : "text-base font-bold"}`}>{value}</div>
    </div>
  );
}
