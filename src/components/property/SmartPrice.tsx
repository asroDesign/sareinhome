import { Icon } from "@/components/Icon";
import { formatMoney, toFa, formatPrice } from "@/lib/format";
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
    <div className="rounded-box shadow-md bg-base-100 p-6">
      <div className="mb-1 flex items-center gap-2">
        <h2 className="text-lg font-medium text-base-content">ارزیابی هوشمند قیمت</h2>
        {manualOverride ? (
          <span className="rounded-full bg-warning/10 px-2 py-0.5 text-2xs font-medium text-warning">تنظیم دستی توسط مدیر</span>
        ) : (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-2xs font-medium text-primary">
            بر پایه {toFa(samples)} آگهی مشابه
          </span>
        )}
      </div>
      <p className="text-xs text-base-content/60">قیمت پیشنهادی سیستم بر اساس آگهی‌های مشابه در همین منطقه.</p>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <PriceBox label="قیمت آگهی" value={formatPrice(currentPrice)} color="bg-base-200 bg-base-200/60 text-base-content" />
        <PriceBox label="قیمت پیشنهادی سیستم" value={formatMoney(suggestedTotal)} color="from-primary to-secondary text-primary" strong />
        <PriceBox
          label="اختلاف با میانگین"
          value={`${percent >= 0 ? "+" : ""}${toFa(percent)}٪`}
          color={isGood ? "from-primary to-secondary text-primary" : isCheap ? "from-primary to-secondary text-primary" : "from-error to-warning text-error"}
        />
      </div>
      {suggestedPerMeter && minPerMeter && maxPerMeter ? (
        <div className="mt-4 rounded-box bg-base-200/60 p-3 text-xs text-base-content/70">
          محدوده قیمت هر متر مربع در آگهی‌های مشابه: از{" "}
          <span className="font-medium text-base-content font-num">{formatPrice(minPerMeter)}</span> تا{" "}
          <span className="font-medium text-base-content font-num">{formatPrice(maxPerMeter)}</span> — میانگین{" "}
          <span className="font-medium text-primary font-num">{formatPrice(suggestedPerMeter)}</span>
        </div>
      ) : null}
      <div className="mt-3 flex items-center gap-2 text-xs text-base-content/60">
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
    <div className={`rounded-box bg-gradient-to-br p-4 text-center ${color}`}>
      <div className="text-xs opacity-80">{label}</div>
      <div className={`mt-1 font-num ${strong ? "text-lg font-semibold" : "text-base font-medium"}`}>{value}</div>
    </div>
  );
}
