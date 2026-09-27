"use client";

import { useState } from "react";
import { toFa, formatPrice } from "@/lib/format";
import { formatJalaliMonthKey } from "@/lib/jalali";
import { JalaliRangePicker } from "@/components/JalaliDatePicker";

const REPORT_REASONS = [
  "قیمت نادرست",
  "آگهی تکراری",
  "فروخته شده / پر شده",
  "اطلاعات نادرست",
  "کلاهبرداری / جعلی",
  "تصاویر نامناسب",
  "شماره تماس نادرست",
  "سایر",
];

export function ShareBar({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const [igOpen, setIgOpen] = useState(false);
  const [captionCopied, setCaptionCopied] = useState(false);
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const igCaption = `${title}\n\n👀 مشاهده کامل: ${url}\n\n#املاک #خرید_ملک #اجاره #املاک‌یاب`;

  const items = [
    { l: "تلگرام", i: "✈️", href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`, onClick: undefined },
    { l: "واتساپ", i: "🟢", href: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`, onClick: undefined },
    { l: "توییتر", i: "🐦", href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`, onClick: undefined },
    { l: "فیسبوک", i: "📘", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, onClick: undefined },
    { l: "لینکدین", i: "💼", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, onClick: undefined },
  ];

  const copy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const copyCaption = () => {
    navigator.clipboard.writeText(igCaption);
    setCaptionCopied(true);
    setTimeout(() => setCaptionCopied(false), 1500);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-3 text-xs font-bold text-slate-500">اشتراک‌گذاری</div>
      <div className="grid grid-cols-3 gap-2">
        {items.map((s) => (
          <a
            key={s.l}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            title={s.l}
            className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 py-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span className="text-lg">{s.i}</span>
            {s.l}
          </a>
        ))}
        <button
          type="button"
          onClick={() => setIgOpen(true)}
          className="col-span-3 flex items-center justify-center gap-2 rounded-lg border border-fuchsia-200 bg-gradient-to-l from-fuchsia-50 to-pink-50 py-2.5 text-[11px] font-bold text-fuchsia-700 hover:bg-fuchsia-100"
        >
          📷 اشتراک در اینستاگرام
        </button>
      </div>
      <button
        onClick={copy}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
      >
        {copied ? "✅ کپی شد" : "🔗 کپی لینک آگهی"}
      </button>

      {igOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setIgOpen(false)}>
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-l from-fuchsia-500 to-pink-600 p-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs opacity-80">اشتراک در اینستاگرام</div>
                  <div className="text-sm font-bold">📷 مراحل ساده</div>
                </div>
                <button onClick={() => setIgOpen(false)} className="grid h-8 w-8 place-items-center rounded-full bg-white/20">✕</button>
              </div>
            </div>
            <div className="space-y-3 p-5 text-sm">
              <p className="rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">
                💡 اینستاگرام از اشتراک مستقیم لینک پشتیبانی نمی‌کند. برای اشتراک‌گذاری:
              </p>
              <ol className="list-decimal space-y-2 pr-4 text-xs leading-6 text-slate-700">
                <li>کپشن آماده را کپی کنید</li>
                <li>تصویر آگهی را ذخیره کرده و در استوری/پست خود قرار دهید</li>
                <li>کپشن را در پست پیست کنید</li>
                <li>لینک را در بیوی خود قرار دهید یا در استوری از استیکر لینک استفاده کنید</li>
              </ol>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="mb-1 text-[11px] font-bold text-slate-500">کپشن آماده:</div>
                <pre className="whitespace-pre-wrap break-words text-[11px] leading-6 text-slate-700">{igCaption}</pre>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={copyCaption}
                  className="flex-1 rounded-lg bg-fuchsia-600 py-2.5 text-sm font-bold text-white hover:bg-fuchsia-700"
                >
                  {captionCopied ? "✅ کپشن کپی شد" : "📋 کپی کپشن"}
                </button>
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 rounded-lg border border-fuchsia-300 bg-white py-2.5 text-center text-sm font-bold text-fuchsia-700 hover:bg-fuchsia-50"
                >
                  باز کردن اینستاگرام ←
                </a>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Suggested price panel + copy-to-price action */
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
        <h2 className="text-lg font-bold text-slate-900">🎯 ارزیابی هوشمند قیمت</h2>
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
        <span>💬</span>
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

export function ReportButton({ propertyId }: { propertyId: number }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [desc, setDesc] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!reason) return;
    setLoading(true);
    try {
      const r = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId, reason, description: desc }),
      });
      const d = await r.json();
      if (d.ok) setDone(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between rounded-lg border border-transparent px-1 py-2 text-xs text-rose-600 hover:bg-rose-50"
      >
        <span>گزارش تخلف</span> <span>🚩</span>
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <div className="font-bold text-slate-900">🚩 گزارش تخلف آگهی</div>
              <button onClick={() => setOpen(false)} className="text-slate-400">✕</button>
            </div>
            {done ? (
              <div className="p-6 text-center">
                <div className="text-4xl">✅</div>
                <div className="mt-2 font-bold text-slate-800">گزارش شما ثبت شد</div>
                <div className="mt-1 text-xs text-slate-500">کارشناسان ما در اسرع وقت بررسی می‌کنند.</div>
                <button onClick={() => { setOpen(false); setDone(false); setReason(""); setDesc(""); }} className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">
                  بستن
                </button>
              </div>
            ) : (
              <div className="p-5">
                <div className="mb-2 text-xs font-bold text-slate-700">دلیل گزارش</div>
                <div className="flex flex-wrap gap-1.5">
                  {REPORT_REASONS.map((r) => (
                    <button
                      key={r}
                      onClick={() => setReason(r)}
                      className={`rounded-lg border px-3 py-1.5 text-xs ${reason === r ? "border-rose-500 bg-rose-50 font-bold text-rose-700" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <textarea
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  rows={3}
                  placeholder="توضیحات (اختیاری)"
                  className="mt-4 w-full rounded-lg border border-slate-200 p-2 text-xs"
                />
                <button
                  disabled={!reason || loading}
                  onClick={submit}
                  className="mt-3 w-full rounded-lg bg-rose-600 py-2.5 text-sm font-bold text-white disabled:opacity-40 hover:bg-rose-700"
                >
                  {loading ? "در حال ارسال..." : "ثبت گزارش"}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}

export function BookingWidget({
  propertyId, pricePerNight, options,
}: {
  propertyId: number;
  pricePerNight: number;
  options: {
    askGuestCount: boolean;
    askCarCount: boolean;
    maxGuests: number | null;
    maxCars: number | null;
  };
}) {
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [guests, setGuests] = useState(2);
  const [cars, setCars] = useState(1);
  const [done, setDone] = useState<null | { id: number; total: number }>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"gateway" | "wallet">("gateway");

  const nights = checkIn && checkOut ? Math.max(1, Math.round((+new Date(checkOut) - +new Date(checkIn)) / 86400000)) : 0;
  const total = nights * pricePerNight;

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId, guestName: name, guestPhone: phone, checkIn, checkOut,
          guestCount: options.askGuestCount ? guests : 1,
          carCount: options.askCarCount ? cars : 0, paymentMethod,
        }),
      });
      const d = await res.json();
      if (d.ok && d.paymentUrl) window.location.href = d.paymentUrl;
      else if (d.ok) setDone({ id: d.booking.id, total: d.booking.amountDueNow });
      else setError(d.error ?? "خطا");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
        <div className="text-4xl">🎉</div>
        <div className="mt-2 font-bold text-emerald-800">رزرو شما با موفقیت ثبت شد</div>
        <div className="mt-1 text-xs text-emerald-700">کد رزرو: {toFa(done.id)}</div>
        <div className="mt-2 text-sm font-extrabold text-emerald-700 font-num">مبلغ: {formatPrice(done.total)}</div>
      </div>
    );
  }

  const maxG = options.maxGuests ?? 20;
  const maxC = options.maxCars ?? 5;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white">📅</span>
        رزرو اقامتگاه
      </div>

      <label className="mb-3 block text-[11px] font-semibold text-slate-600">
        تاریخ ورود و خروج
        <div className="mt-1">
          <JalaliRangePicker from={checkIn} to={checkOut} onChange={(f, t) => { setCheckIn(f); setCheckOut(t); }} />
        </div>
      </label>

      {options.askGuestCount ? (
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-600">
            <span>👥 تعداد نفرات</span>
            <span className="font-num font-bold text-emerald-700">{toFa(guests)} نفر</span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setGuests(Math.max(1, guests - 1))} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 font-bold">−</button>
            <input type="range" min={1} max={maxG} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="flex-1 accent-emerald-600" />
            <button type="button" onClick={() => setGuests(Math.min(maxG, guests + 1))} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 font-bold">+</button>
          </div>
          {options.maxGuests ? <div className="mt-1 text-[10px] text-slate-400">حداکثر ظرفیت: {toFa(options.maxGuests)} نفر</div> : null}
        </div>
      ) : null}

      {options.askCarCount ? (
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-600">
            <span>🚗 تعداد ماشین</span>
            <span className="font-num font-bold text-emerald-700">{toFa(cars)} خودرو</span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setCars(Math.max(0, cars - 1))} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 font-bold">−</button>
            <input type="range" min={0} max={maxC} value={cars} onChange={(e) => setCars(Number(e.target.value))} className="flex-1 accent-emerald-600" />
            <button type="button" onClick={() => setCars(Math.min(maxC, cars + 1))} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 font-bold">+</button>
          </div>
          {options.maxCars ? <div className="mt-1 text-[10px] text-slate-400">ظرفیت پارکینگ: {toFa(options.maxCars)} خودرو</div> : null}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <label className="text-[11px] font-semibold text-slate-600">
          نام مهمان
          <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-2 text-xs" placeholder="نام کامل" />
        </label>
        <label className="text-[11px] font-semibold text-slate-600">
          موبایل
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-2 text-xs font-num" placeholder="09xxxxxxxxx" />
        </label>
      </div>

      <div className="mt-3 space-y-2 rounded-xl bg-emerald-50/60 p-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-slate-600">{toFa(nights || 0)} شب × {formatPrice(pricePerNight)}</span>
          <span className="font-num text-slate-700">{formatPrice(nights * pricePerNight)}</span>
        </div>
        <div className="flex items-center justify-between border-t border-emerald-100 pt-2">
          <span className="font-bold text-emerald-900">مبلغ کل</span>
          <span className="text-lg font-extrabold text-emerald-700 font-num">{formatPrice(total)}</span>
        </div>
      </div>

      {error ? <div className="mt-2 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{error}</div> : null}

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <button type="button" onClick={() => setPaymentMethod("gateway")} className={`rounded-lg border p-2 font-bold ${paymentMethod === "gateway" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200"}`}>💳 درگاه پرداخت</button>
        <button type="button" onClick={() => setPaymentMethod("wallet")} className={`rounded-lg border p-2 font-bold ${paymentMethod === "wallet" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200"}`}>👛 کیف پول</button>
      </div>

      <button
        onClick={submit}
        disabled={!name || !phone || !checkIn || !checkOut || nights === 0 || loading}
        className="mt-3 w-full rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 py-2.5 text-sm font-bold text-white disabled:opacity-40 hover:shadow"
      >
        {loading ? "در حال رزرو..." : "🎫 رزرو و پرداخت"}
      </button>
    </div>
  );
}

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
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-lg font-bold text-slate-900">📈 نمودار قیمت منطقه</div>
          <div className="text-xs text-slate-500">میانگین قیمت هر متر مربع در {toFa(sorted.length)} ماه گذشته</div>
        </div>
        <div className={`rounded-full px-3 py-1 text-[11px] font-bold ${trend >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
          {trend >= 0 ? "↑" : "↓"} {toFa(Math.abs(trend))}٪ نسبت به ماه قبل
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[500px] w-full" style={{ height: 220 }}>
          <defs>
            <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Y-axis gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => {
            const y = PAD + chartH * frac;
            return (
              <g key={i}>
                <line x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="#f1f5f9" strokeWidth="1" />
              </g>
            );
          })}
          {/* Area */}
          <path d={areaPath} fill="url(#chartFill)" />
          {/* Line */}
          <path d={linePath} fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Points */}
          {points.map((p, i) => (
            <g key={i} className="group cursor-pointer">
              <circle cx={p.x} cy={p.y} r={4} fill="white" stroke="#059669" strokeWidth="2" />
              <circle cx={p.x} cy={p.y} r={14} fill="transparent" />
              <title>{`${formatJalaliMonthKey(p.monthKey)} — ${formatPrice(p.avgPricePerMeter)}`}</title>
            </g>
          ))}
          {/* X-axis labels */}
          {points.map((p, i) => {
            if (i % Math.ceil(points.length / 6) !== 0 && i !== points.length - 1) return null;
            const label = formatJalaliMonthKey(p.monthKey).split(" ")[0];
            return (
              <text key={i} x={p.x} y={H - 6} textAnchor="middle" fontSize="9" fill="#64748b" fontFamily="inherit">{label}</text>
            );
          })}
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-center text-xs md:grid-cols-4">
        <Stat label="ماه جاری" value={formatPrice(currentAvg)} color="text-emerald-700" />
        <Stat label="میانگین ۱۲ ماه" value={formatPrice(totalAvg)} color="text-slate-700" />
        <Stat label="کمترین" value={formatPrice(overallMin)} color="text-rose-600" />
        <Stat label="بیشترین" value={formatPrice(overallMax)} color="text-indigo-600" />
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <div className="text-[10px] text-slate-500">{label}</div>
      <div className={`mt-1 text-sm font-bold ${color} font-num`}>{value}</div>
    </div>
  );
}

export function MediaTabs({
  images, videos, virtualTourUrl, floorPlanUrl, threeDModelUrl, brochureUrl,
}: {
  images: string[];
  videos: string[];
  virtualTourUrl: string | null;
  floorPlanUrl: string | null;
  threeDModelUrl: string | null;
  brochureUrl: string | null;
}) {
  const tabs: { key: string; label: string; count?: number }[] = [
    { key: "photos", label: "تصاویر", count: images.length },
  ];
  if (videos.length > 0) tabs.push({ key: "videos", label: "ویدیو", count: videos.length });
  if (virtualTourUrl) tabs.push({ key: "tour", label: "تور مجازی ۳۶۰°" });
  if (floorPlanUrl) tabs.push({ key: "plan", label: "نقشه ساختمان" });
  if (threeDModelUrl) tabs.push({ key: "3d", label: "مدل ۳ بعدی" });
  if (brochureUrl) tabs.push({ key: "brochure", label: "بروشور PDF" });

  const [tab, setTab] = useState(tabs[0].key);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap gap-1 border-b border-slate-100 p-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3 py-2 text-xs font-bold ${
              tab === t.key ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t.label}{t.count !== undefined ? ` (${toFa(t.count)})` : ""}
          </button>
        ))}
      </div>
      <div className="p-3">
        {tab === "photos" && (
          <div className="grid grid-cols-3 gap-2">
            {images.map((img, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={img} alt={`img-${i}`} className="aspect-square rounded-lg object-cover" />
            ))}
          </div>
        )}
        {tab === "videos" && (
          <div className="space-y-3">
            {videos.map((v, i) => (
              <video key={i} src={v} controls playsInline className="w-full rounded-lg bg-black" />
            ))}
          </div>
        )}
        {tab === "tour" && virtualTourUrl && (
          <div className="aspect-video overflow-hidden rounded-lg">
            <iframe src={virtualTourUrl} className="h-full w-full" allow="fullscreen; gyroscope; accelerometer" title="تور مجازی" />
          </div>
        )}
        {tab === "plan" && floorPlanUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={floorPlanUrl} alt="نقشه ساختمان" className="w-full rounded-lg object-contain" />
        )}
        {tab === "3d" && threeDModelUrl && (
          <div className="grid place-items-center rounded-lg bg-slate-900 p-8 text-white">
            <div className="text-4xl">🧊</div>
            <div className="mt-2 text-sm font-bold">مدل سه‌بعدی</div>
            <a href={threeDModelUrl} target="_blank" rel="noopener noreferrer" className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold hover:bg-emerald-700">
              مشاهده مدل ←
            </a>
          </div>
        )}
        {tab === "brochure" && brochureUrl && (
          <div className="grid place-items-center rounded-lg bg-slate-50 p-8 text-slate-700">
            <div className="text-4xl">📄</div>
            <div className="mt-2 text-sm font-bold">بروشور PDF</div>
            <a href={brochureUrl} target="_blank" rel="noopener noreferrer" className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white">
              دانلود بروشور ←
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
