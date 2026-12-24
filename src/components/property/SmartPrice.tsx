import { IconTile, type Tone } from "@/components/ui";
import type { IconProps } from "@/components/Icon";
import { formatMoney, toFa } from "@/lib/format";

type Verdict = { tone: Tone; badge: string; icon: IconProps["name"]; label: string; note: string };

const VERDICTS: Record<"cheap" | "fair" | "high", Verdict> = {
  cheap: { tone: "success", badge: "badge-success", icon: "ArrowDown", label: "پایین‌تر از بازار", note: "قیمت این آگهی کمتر از آگهی‌های مشابه است؛ پیش از تصمیم، شرایط و مدارک ملک را بررسی کنید." },
  fair: { tone: "primary", badge: "badge-primary", icon: "TickCircle", label: "نزدیک به بازار", note: "قیمت این آگهی با آگهی‌های مشابه همین منطقه هم‌خوانی دارد." },
  high: { tone: "warning", badge: "badge-warning", icon: "ArrowUp", label: "بالاتر از بازار", note: "قیمت این آگهی از آگهی‌های مشابه بیشتر است؛ امکانات ملک را در نظر بگیرید و درباره قیمت گفتگو کنید." },
};

/** Where the asking price sits between the cheapest and dearest similar listings. */
export function SmartPrice({
  currentPrice, suggestedTotal, suggestedPerMeter, minPerMeter, maxPerMeter, samples, area, manualOverride,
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
  const percent = Math.round(((currentPrice - suggestedTotal) / suggestedTotal) * 100);
  const v = VERDICTS[percent < -10 ? "cheap" : percent > 10 ? "high" : "fair"];
  const perMeter = Math.round(currentPrice / area);

  // The scale always contains both markers, even when this listing is an outlier.
  const hasRange = Boolean(suggestedPerMeter && minPerMeter && maxPerMeter && maxPerMeter > minPerMeter);
  const low = Math.min(minPerMeter ?? 0, perMeter, suggestedPerMeter ?? perMeter);
  const high = Math.max(maxPerMeter ?? 0, perMeter, suggestedPerMeter ?? perMeter);
  const at = (value: number) => ((value - low) / (high - low || 1)) * 100;
  const keepInside = (value: number) => Math.min(92, Math.max(8, value));

  return (
    <section className="card bg-base-100 p-6" aria-labelledby="smart-price-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <IconTile icon="Chart" tone="primary" />
          <div>
            <h2 id="smart-price-title" className="ds-title text-base-content">ارزیابی هوشمند قیمت</h2>
            <p className="ds-small text-base-content/70">
              {manualOverride ? "قیمت مرجع را مدیر سایت تنظیم کرده است" : `مقایسه با ${toFa(samples)} آگهی مشابه در همین منطقه`}
            </p>
          </div>
        </div>
        <span className={`badge badge-soft ${v.badge}`}>{v.label}</span>
      </div>

      <dl className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-3 sm:[&>div+div]:border-s sm:[&>div+div]:border-base-300 sm:[&>div+div]:ps-6">
        <Figure label="قیمت این آگهی" value={formatMoney(currentPrice)} />
        <Figure label="قیمت پیشنهادی" value={formatMoney(suggestedTotal)} className="sm:ps-6" />
        <Figure
          label="اختلاف با پیشنهاد" className="sm:ps-6"
          value={percent === 0 ? "بدون اختلاف" : `${toFa(Math.abs(percent))}٪ ${percent > 0 ? "بیشتر" : "کمتر"}`}
        />
      </dl>

      {hasRange ? (
        <div className="mt-7 rounded-field bg-base-200 px-5 pb-5 pt-4">
          <div className="ds-small text-base-content/75">قیمت هر متر مربع در آگهی‌های مشابه</div>
          <div className="relative mx-2 mt-11">
            <span className="absolute bottom-4 -translate-x-1/2 whitespace-nowrap rounded-selector bg-base-content px-2 py-1 text-xs text-base-100 rtl:translate-x-1/2" style={{ insetInlineStart: `${keepInside(at(perMeter))}%` }}>
              این آگهی <span className="font-num">{formatMoney(perMeter)}</span>
            </span>
            <div className="relative h-2 rounded-full bg-base-300">
              {/* Band of similar listings */}
              <span className="absolute inset-y-0 rounded-full bg-primary/35" style={{ insetInlineStart: `${at(minPerMeter!)}%`, insetInlineEnd: `${100 - at(maxPerMeter!)}%` }} />
              <span className="absolute top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary" style={{ insetInlineStart: `${at(suggestedPerMeter!)}%` }} />
              <span className="absolute top-1/2 size-4 -translate-y-1/2 translate-x-1/2 rounded-full border-4 border-base-100 bg-base-content shadow-md" style={{ insetInlineStart: `${at(perMeter)}%` }} />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap justify-between gap-x-4 gap-y-1 ds-small text-base-content/75">
            <span>کمترین <b className="font-num font-medium text-base-content">{formatMoney(minPerMeter!)}</b></span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 rounded-full bg-primary" aria-hidden="true" />میانگین <b className="font-num font-medium text-base-content">{formatMoney(suggestedPerMeter!)}</b></span>
            <span>بیشترین <b className="font-num font-medium text-base-content">{formatMoney(maxPerMeter!)}</b></span>
          </div>
        </div>
      ) : null}

      <div className="mt-5 flex items-start gap-3">
        <IconTile icon={v.icon} tone={v.tone} />
        <p className="self-center ds-body text-base-content/85">{v.note}</p>
      </div>
    </section>
  );
}

function Figure({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <dt className="ds-small text-base-content/70">{label}</dt>
      <dd className="mt-1 text-lg font-medium font-num text-base-content">{value}</dd>
    </div>
  );
}
