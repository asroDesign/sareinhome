"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toFa, formatPrice } from "@/lib/format";
import { formatJalaliMonthKey } from "@/lib/jalali";
import { JalaliRangePicker } from "@/components/JalaliDatePicker";
import { Icon } from "@/components/Icon";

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
  const igCaption = `${title}\n\nمشاهده کامل: ${url}\n\n#املاک #خرید_ملک #اجاره #املاک‌یاب`;

  const items = [
    { l: "تلگرام", i: "تلگرام", href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`, onClick: undefined },
    { l: "واتساپ", i: "واتساپ", href: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`, onClick: undefined },
    { l: "توییتر", i: "توییتر", href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`, onClick: undefined },
    { l: "فیسبوک", i: "فیسبوک", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, onClick: undefined },
    { l: "لینکدین", i: "لینکدین", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, onClick: undefined },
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
            <Icon name="Global" size={16} />
            {s.l}
          </a>
        ))}
        <button
          type="button"
          onClick={() => setIgOpen(true)}
          className="col-span-3 flex items-center justify-center gap-2 rounded-lg border border-fuchsia-200 bg-gradient-to-l from-fuchsia-50 to-pink-50 py-2.5 text-[11px] font-bold text-fuchsia-700 hover:bg-fuchsia-100"
        >
          اشتراک در اینستاگرام
        </button>
      </div>
      <button
        onClick={copy}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
      >
        {copied ? "کپی شد" : "کپی لینک آگهی"}
      </button>

      {igOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setIgOpen(false)}>
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-l from-fuchsia-500 to-pink-600 p-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs opacity-80">اشتراک در اینستاگرام</div>
                  <div className="text-sm font-bold">مراحل ساده</div>
                </div>
                <button onClick={() => setIgOpen(false)} className="grid h-8 w-8 place-items-center rounded-full bg-white/20">✕</button>
              </div>
            </div>
            <div className="space-y-3 p-5 text-sm">
              <p className="rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">
                اینستاگرام از اشتراک مستقیم لینک پشتیبانی نمی‌کند. برای اشتراک‌گذاری:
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
                  {captionCopied ? "کپشن کپی شد" : "کپی کپشن"}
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
        <span>گزارش تخلف</span> <Icon name="Flag" size={16} />
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <div className="font-bold text-slate-900">گزارش تخلف آگهی</div>
              <button onClick={() => setOpen(false)} className="text-slate-400">✕</button>
            </div>
            {done ? (
              <div className="p-6 text-center">
                <div className="text-4xl"><Icon name="TickCircle" size={32} /></div>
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
  const [otp, setOtp] = useState("");
  const [devCode, setDevCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);
  const [guests, setGuests] = useState(2);
  const [cars, setCars] = useState(1);
  const [waitingBookingId, setWaitingBookingId] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quote, setQuote] = useState<{ total: number; amountDueNow: number; nights: number; requiresApproval: boolean; checkIn: string; checkOut: string } | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  const paymentStarted = useRef(false);

  const nights = checkIn && checkOut ? Math.max(1, Math.round((+new Date(checkOut) - +new Date(checkIn)) / 86400000)) : 0;

  useEffect(() => {
    if (!checkIn || !checkOut || nights < 1) {
      const timer = window.setTimeout(() => { setQuote(null); setQuoteError(""); setQuoteLoading(false); }, 0);
      return () => window.clearTimeout(timer);
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setQuoteLoading(true); setQuoteError(""); setQuote(null);
      try {
        const params = new URLSearchParams({ propertyId: String(propertyId), checkIn, checkOut });
        const response = await fetch(`/api/bookings/quote?${params}`, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok || !data.ok) throw new Error(data.error ?? "محاسبه مبلغ رزرو انجام نشد.");
        setQuote({ total: Number(data.total), amountDueNow: Number(data.amountDueNow), nights: Number(data.nights), requiresApproval: Boolean(data.requiresApproval), checkIn, checkOut });
      } catch (e) {
        if (!controller.signal.aborted) setQuoteError(e instanceof Error ? e.message : "بررسی تاریخ‌ها انجام نشد.");
      } finally { if (!controller.signal.aborted) setQuoteLoading(false); }
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [propertyId, checkIn, checkOut, nights]);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include", cache: "no-store" }).then((response) => response.json()).then((data) => {
      if (data.ok && data.user?.isVerified && data.user.phone) {
        setPhone(data.user.phone); setName(data.user.name ?? ""); setVerifiedPhone(data.user.phone);
      }
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!otpSent || resendSeconds <= 0) return;
    const timer = window.setInterval(() => setResendSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [otpSent, resendSeconds]);

  const startPayment = useCallback(async (bookingId: number) => {
    if (paymentStarted.current) return;
    paymentStarted.current = true;
    setLoading(true); setError(null);
    try {
      const response = await fetch("/api/payment/booking", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ bookingId }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok || !data.paymentUrl) throw new Error(data.error ?? "ساخت لینک پرداخت ناموفق بود.");
      window.location.assign(data.paymentUrl);
    } catch (e) {
      paymentStarted.current = false;
      setError(e instanceof Error ? e.message : "خطا در انتقال به درگاه پرداخت.");
      setWaitingBookingId(null);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!waitingBookingId) return;
    const timer = window.setInterval(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    const poll = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/bookings?id=${waitingBookingId}`, { credentials: "include", cache: "no-store" });
        const data = await response.json();
        if (!response.ok || !data.ok) throw new Error(data.error ?? "بررسی وضعیت رزرو ناموفق بود.");
        if (data.status === "confirmed") { window.clearInterval(poll); await startPayment(waitingBookingId); }
        if (data.status === "cancelled" || data.status === "expired") {
          window.clearInterval(poll); setWaitingBookingId(null); setError("درخواست رزرو تأیید نشد یا مهلت پاسخ میزبان پایان یافت.");
        }
      } catch (e) {
        window.clearInterval(poll); setWaitingBookingId(null);
        setError(e instanceof Error ? e.message : "بررسی رزرو ناموفق بود.");
      }
    }, 1000);
    return () => { window.clearInterval(timer); window.clearInterval(poll); };
  }, [waitingBookingId, startPayment]);

  const sendOtp = async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch("/api/auth/request-otp", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error ?? "ارسال کد ناموفق بود.");
      setOtpSent(true); setOtp(""); setDevCode(data.devCode ?? ""); setResendSeconds(60);
    } catch (e) { setError(e instanceof Error ? e.message : "ارسال کد ناموفق بود."); }
    finally { setLoading(false); }
  };

  const verifyOtp = async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ phone, code: otp }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error ?? "کد تأیید نادرست است.");
      const meResponse = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" });
      const me = await meResponse.json();
      if (!me.ok || !me.user?.isVerified) throw new Error("نشست تأیید شماره ایجاد نشد؛ دوباره تلاش کنید.");
      setPhone(me.user.phone); setVerifiedPhone(me.user.phone); setName(me.user.name ?? name); setOtpSent(false); setDevCode("");
    } catch (e) { setError(e instanceof Error ? e.message : "تأیید شماره ناموفق بود."); }
    finally { setLoading(false); }
  };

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
          carCount: options.askCarCount ? cars : 0,
        }),
      });
      const d = await res.json();
      if (!res.ok || !d.ok) throw new Error(d.error ?? "رزرو ثبت نشد.");
      if (d.requiresApproval) { paymentStarted.current = false; setSecondsLeft(d.holdSeconds ?? 900); setWaitingBookingId(d.booking.id); }
      else await startPayment(d.booking.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ثبت رزرو ناموفق بود.");
    } finally {
      setLoading(false);
    }
  };

  if (waitingBookingId) {
    return (
      <div className="overflow-hidden rounded-[1.75rem] border border-amber-200 bg-white shadow-xl shadow-slate-900/5">
        <div className="bg-amber-50 p-5 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-100 text-amber-800"><Icon name="Clock" size={24} /></div>
          <div className="mt-3 font-extrabold text-slate-900">در انتظار پاسخ میزبان</div>
          <p className="mt-1 text-xs leading-6 text-slate-600">پس از تأیید، مرحله پرداخت برای شما باز می‌شود.</p>
        </div>
        <div className="p-5 text-center">
          <div className="text-[11px] text-slate-500">مهلت باقی‌مانده</div>
          <div className="mt-1 text-3xl font-black text-amber-700 font-num">{toFa(Math.floor(secondsLeft / 60))}:{toFa(String(secondsLeft % 60).padStart(2, "0"))}</div>
          <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">کد درخواست <b className="font-num text-slate-900">{toFa(waitingBookingId)}</b></div>
        </div>
        {error && <p className="mt-2 text-xs text-rose-700">{error}</p>}
      </div>
    );
  }

  const maxG = options.maxGuests ?? 20;
  const maxC = options.maxCars ?? 5;

  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-xl shadow-slate-900/5">
      <div className="bg-slate-950 px-5 py-5 text-white">
        <div className="flex items-center justify-between gap-3">
          <div><div className="text-xs font-medium text-slate-300">شروع قیمت برای هر شب</div><div className="mt-1 text-2xl font-black font-num">{formatPrice(pricePerNight)}</div></div>
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-emerald-300"><Icon name="Calendar1" size={23} /></div>
        </div>
        <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-300"><span className="h-2 w-2 rounded-full bg-emerald-400" />تاریخ سفر را انتخاب کنید تا هزینه محاسبه شود</div>
      </div>
      <div className="space-y-5 p-5">
        <div>
          <div className="mb-2 text-xs font-extrabold text-slate-800">۱. انتخاب تاریخ سفر</div>
          <JalaliRangePicker from={checkIn} to={checkOut} onChange={(f, t) => { setCheckIn(f); setCheckOut(t); }} />
        </div>

      {options.askGuestCount ? (
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700">تعداد مهمان</span>
            <span className="font-num font-extrabold text-slate-900">{toFa(guests)} نفر</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-2">
            <button type="button" aria-label="کاهش تعداد مهمان" onClick={() => setGuests(Math.max(1, guests - 1))} className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-lg font-bold text-slate-700 hover:bg-slate-200">−</button>
            <span className="text-xs text-slate-500">بزرگسال</span>
            <button type="button" aria-label="افزایش تعداد مهمان" onClick={() => setGuests(Math.min(maxG, guests + 1))} className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-lg font-bold text-slate-700 hover:bg-slate-200">+</button>
          </div>
          {options.maxGuests ? <div className="mt-1.5 text-[11px] text-slate-400">حداکثر ظرفیت {toFa(options.maxGuests)} نفر</div> : null}
        </div>
      ) : null}

      {options.askCarCount ? (
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700">تعداد خودرو</span>
            <span className="font-num font-extrabold text-slate-900">{toFa(cars)} خودرو</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-2">
            <button type="button" aria-label="کاهش تعداد خودرو" onClick={() => setCars(Math.max(0, cars - 1))} className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-lg font-bold text-slate-700 hover:bg-slate-200">−</button>
            <span className="text-xs text-slate-500">خودرو</span>
            <button type="button" aria-label="افزایش تعداد خودرو" onClick={() => setCars(Math.min(maxC, cars + 1))} className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-lg font-bold text-slate-700 hover:bg-slate-200">+</button>
          </div>
          {options.maxCars ? <div className="mt-1.5 text-[11px] text-slate-400">ظرفیت پارکینگ {toFa(options.maxCars)} خودرو</div> : null}
        </div>
      ) : null}

      <div>
        <div className="mb-2 text-xs font-extrabold text-slate-800">۲. مشخصات رزروکننده</div>
        <label className="block text-xs font-semibold text-slate-600">
          نام و نام خانوادگی
          <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10" placeholder="نام کامل مهمان" autoComplete="name" />
        </label>
        <label className="mt-3 block text-xs font-semibold text-slate-600">
          شماره موبایل
          <input dir="ltr" value={phone} onChange={(e) => { setPhone(e.target.value); setVerifiedPhone(""); setOtpSent(false); setDevCode(""); }} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-left text-sm font-num outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10" placeholder="09xxxxxxxxx" autoComplete="tel" inputMode="tel" />
        </label>
      </div>

      {verifiedPhone === phone ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs font-bold text-emerald-800"><Icon name="TickCircle" size={18} />شماره موبایل تأیید شده است</div>
      ) : otpSent ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <label className="block text-xs font-semibold leading-6 text-slate-700">کد تأیید ارسال‌شده به <span dir="ltr" className="font-num">{phone}</span>
            <input inputMode="numeric" dir="ltr" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-center text-xl tracking-[.5em] font-num outline-none focus:border-emerald-500" placeholder="------" />
          </label>
          {devCode && <p className="text-center text-[11px] text-amber-700">کد آزمایشی: <b className="font-num">{devCode}</b></p>}
          <div className="flex gap-2">
            <button type="button" onClick={verifyOtp} disabled={loading || otp.length !== 6} className="flex-1 rounded-xl bg-emerald-700 px-3 py-3 text-xs font-bold text-white disabled:opacity-40">تأیید و ادامه</button>
            <button type="button" onClick={sendOtp} disabled={loading || resendSeconds > 0} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-bold text-slate-600 disabled:opacity-40">{resendSeconds > 0 ? `${toFa(resendSeconds)} ثانیه` : "ارسال دوباره"}</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={sendOtp} disabled={loading || !phone} className="w-full rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-40">ارسال کد یکبارمصرف برای تأیید موبایل</button>
      )}

      <div className="rounded-2xl border border-slate-200 p-4">
        <div className="mb-3 flex items-center justify-between gap-2"><div className="text-xs font-extrabold text-slate-800">خلاصه هزینه</div>{quote?.requiresApproval ? <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800">پرداخت پس از تأیید میزبان</span> : null}</div>
        {quoteLoading ? <div className="animate-pulse rounded-lg bg-slate-100 py-5 text-center text-xs text-slate-500">در حال بررسی قیمت و ظرفیت تاریخ‌ها…</div> : quote ? <>
          <div className="flex items-center justify-between text-xs text-slate-600"><span>{toFa(quote.nights)} شب اقامت</span><span className="font-num text-slate-800">{formatPrice(quote.total)}</span></div>
          <div className="mt-3 flex items-center justify-between border-t border-dashed border-slate-200 pt-3"><span className="text-xs font-bold text-slate-700">مبلغ اقامت</span><span className="text-xl font-black text-emerald-700 font-num">{formatPrice(quote.total)}</span></div>
          {quote.amountDueNow < quote.total ? <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-xs"><span className="font-bold text-emerald-900">پرداخت آنلاین{quote.requiresApproval ? " پس از تأیید" : ""}</span><b className="font-num text-emerald-800">{formatPrice(quote.amountDueNow)}</b></div> : null}
          <p className="mt-2 text-[10px] leading-5 text-slate-500">قیمت بر اساس تقویم همین اقامتگاه محاسبه شده و هنگام ثبت نهایی دوباره کنترل می‌شود.</p>
        </> : <p className="rounded-lg bg-slate-50 p-3 text-center text-xs text-slate-500">تاریخ ورود و خروج را انتخاب کنید تا مبلغ و ظرفیت بررسی شود.</p>}
        {quoteError ? <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-xs leading-5 text-rose-700">{quoteError}</p> : null}
      </div>

      {error ? <div className="mt-2 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{error}</div> : null}
      <div className="flex gap-2 rounded-xl bg-slate-50 p-3 text-[11px] leading-5 text-slate-500"><Icon name="Lock1" size={17} className="shrink-0 text-emerald-700" />شماره موبایل تأیید می‌شود. پرداخت آنلاین پس از تأیید میزبان یا برای رزرو فوری انجام خواهد شد.</div>

      <button
        onClick={submit}
        disabled={name.trim().length < 2 || !checkIn || !checkOut || nights === 0 || loading || quoteLoading || !quote || quote.nights !== nights || quote.checkIn !== checkIn || quote.checkOut !== checkOut || !!quoteError || verifiedPhone !== phone}
        className="w-full rounded-xl bg-emerald-700 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {loading ? "در حال بررسی درخواست…" : quoteLoading ? "در حال بررسی تاریخ و قیمت…" : quote?.requiresApproval ? "ارسال درخواست برای میزبان" : "ادامه و پرداخت امن"}
      </button>
      <p className="text-center text-[10px] leading-5 text-slate-400">درخواست شما پس از تکمیل اطلاعات برای میزبان ارسال می‌شود.</p>
      </div>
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
          <div className="text-lg font-bold text-slate-900">نمودار قیمت منطقه</div>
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
            <div className="text-4xl"><Icon name="Box1" size={32} /></div>
            <div className="mt-2 text-sm font-bold">مدل سه‌بعدی</div>
            <a href={threeDModelUrl} target="_blank" rel="noopener noreferrer" className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold hover:bg-emerald-700">
              مشاهده مدل ←
            </a>
          </div>
        )}
        {tab === "brochure" && brochureUrl && (
          <div className="grid place-items-center rounded-lg bg-slate-50 p-8 text-slate-700">
            <div className="text-4xl"><Icon name="DocumentText" size={32} /></div>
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
