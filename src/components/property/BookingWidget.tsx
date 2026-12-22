"use client";
import { Icon } from "@/components/Icon";
import { useCallback, useEffect, useRef, useState } from "react";
import { toFa, formatPrice } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { JalaliRangePicker } from "@/components/JalaliDatePicker";
import { TextInput } from "@/components/forms";
export type InquiryOffer = {
  id: number;
  offerPrice: number;
  expiresAt: string | null;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  guests: number;
};

export function BookingWidget({
  propertyId, pricePerNight, options, offer = null,
}: {
  propertyId: number;
  pricePerNight: number;
  options: {
    askGuestCount: boolean;
    askCarCount: boolean;
    maxGuests: number | null;
    maxCars: number | null;
  };
  offer?: InquiryOffer | null;
}) {
  const [checkIn, setCheckIn] = useState(offer?.checkIn ?? "");
  const [checkOut, setCheckOut] = useState(offer?.checkOut ?? "");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [devCode, setDevCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);
  const [guests, setGuests] = useState(offer?.guests ?? 2);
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
    // Offer mode: the price is fixed by the host's offer — no calendar quote.
    if (offer) {
      const timer = window.setTimeout(() => {
        setQuoteLoading(false); setQuoteError("");
        setQuote(nights < 1 ? null : { total: offer.offerPrice * nights, amountDueNow: offer.offerPrice * nights, nights, requiresApproval: false, checkIn, checkOut });
      }, 0);
      return () => window.clearTimeout(timer);
    }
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
  }, [propertyId, checkIn, checkOut, nights, offer]);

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
          ...(offer ? { inquiryResponseId: offer.id } : {}),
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
      <div className="overflow-hidden rounded-[1.75rem] border border-warning/30 bg-base-100 shadow-xl shadow-neutral">
        <div className="bg-warning/10 p-5 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-warning/10 text-warning"><Icon name="Clock" size={24} /></div>
          <div className="mt-3 font-extrabold text-base-content">در انتظار پاسخ میزبان</div>
          <p className="mt-1 text-xs leading-6 text-base-content/70">پس از تأیید، مرحله پرداخت برای شما باز می‌شود.</p>
        </div>
        <div className="p-5 text-center">
          <div className="text-[11px] text-base-content/60">مهلت باقی‌مانده</div>
          <div className="mt-1 text-3xl font-black text-warning font-num">{toFa(Math.floor(secondsLeft / 60))}:{toFa(String(secondsLeft % 60).padStart(2, "0"))}</div>
          <div className="mt-3 rounded-xl bg-base-200/60 px-3 py-2 text-xs text-base-content/70">کد درخواست <b className="font-num text-base-content">{toFa(waitingBookingId)}</b></div>
        </div>
        {error && <p className="mt-2 text-xs text-error">{error}</p>}
      </div>
    );
  }

  const maxG = options.maxGuests ?? 20;
  const maxC = options.maxCars ?? 5;

  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-base-300 bg-base-100 shadow-xl shadow-neutral">
      <div className="bg-neutral px-5 py-5 text-white">
        <div className="flex items-center justify-between gap-3">
          <div><div className="text-xs font-medium text-base-content/60">{offer ? "قیمت پیشنهادی میزبان برای هر شب" : "شروع قیمت برای هر شب"}</div><div className="mt-1 text-2xl font-black font-num">{formatPrice(offer ? offer.offerPrice : pricePerNight)}</div></div>
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-success"><Icon name="Calendar1" size={23} /></div>
        </div>
        <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3 text-[11px] text-base-content/60"><span className="h-2 w-2 rounded-full bg-success" />{offer ? "این پیشنهاد فقط برای تاریخ‌های استعلام شما معتبر است." : "تاریخ سفر را انتخاب کنید تا هزینه محاسبه شود"}</div>
      </div>
      {offer ? (
        <div className="mx-5 mt-4 flex items-center justify-between rounded-2xl border border-success/30 bg-success/10 px-4 py-3 text-xs font-bold text-success">
          <span>پیشنهاد میزبان تا پایان مهلت اعتبار:</span>
          <span className="font-num"><OfferValidityLabel expiresAt={offer.expiresAt} /></span>
        </div>
      ) : null}
      <div className="space-y-5 p-5">
        <div>
          <div className="mb-2 text-xs font-extrabold text-base-content">۱. انتخاب تاریخ سفر</div>
          {offer ? (
            <div className="rounded-2xl border border-dashed border-success/40 bg-success/5 p-4 text-sm font-bold text-base-content">
              {formatJalaliLabel(offer.checkIn)} تا {formatJalaliLabel(offer.checkOut)} — <span className="text-xs text-base-content/60">تاریخ‌های استعلام (تغییرناپذیر)</span>
            </div>
          ) : (
            <JalaliRangePicker from={checkIn} to={checkOut} onChange={(f, t) => { setCheckIn(f); setCheckOut(t); }} />
          )}
        </div>

      {options.askGuestCount ? (
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-bold text-base-content">تعداد مهمان</span>
            <span className="font-num font-extrabold text-base-content">{toFa(guests)} نفر</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-base-300 p-2">
            <button type="button" aria-label="کاهش تعداد مهمان" onClick={() => setGuests(Math.max(1, guests - 1))} className="grid h-9 w-9 place-items-center rounded-lg bg-base-200 text-lg font-bold text-base-content hover:bg-base-300">−</button>
            <span className="text-xs text-base-content/60">بزرگسال</span>
            <button type="button" aria-label="افزایش تعداد مهمان" onClick={() => setGuests(Math.min(maxG, guests + 1))} className="grid h-9 w-9 place-items-center rounded-lg bg-base-200 text-lg font-bold text-base-content hover:bg-base-300">+</button>
          </div>
          {options.maxGuests ? <div className="mt-1.5 text-[11px] text-base-content/65">حداکثر ظرفیت {toFa(options.maxGuests)} نفر</div> : null}
        </div>
      ) : null}

      {options.askCarCount ? (
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-bold text-base-content">تعداد خودرو</span>
            <span className="font-num font-extrabold text-base-content">{toFa(cars)} خودرو</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-base-300 p-2">
            <button type="button" aria-label="کاهش تعداد خودرو" onClick={() => setCars(Math.max(0, cars - 1))} className="grid h-9 w-9 place-items-center rounded-lg bg-base-200 text-lg font-bold text-base-content hover:bg-base-300">−</button>
            <span className="text-xs text-base-content/60">خودرو</span>
            <button type="button" aria-label="افزایش تعداد خودرو" onClick={() => setCars(Math.min(maxC, cars + 1))} className="grid h-9 w-9 place-items-center rounded-lg bg-base-200 text-lg font-bold text-base-content hover:bg-base-300">+</button>
          </div>
          {options.maxCars ? <div className="mt-1.5 text-[11px] text-base-content/65">ظرفیت پارکینگ {toFa(options.maxCars)} خودرو</div> : null}
        </div>
      ) : null}

      <div>
        <div className="mb-2 text-xs font-extrabold text-base-content">۲. مشخصات رزروکننده</div>
        <label className="block text-xs font-semibold text-base-content/70">
          نام و نام خانوادگی
          <TextInput value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 w-full outline-none" placeholder="نام کامل مهمان" autoComplete="name" />
        </label>
        <label className="mt-3 block text-xs font-semibold text-base-content/70">
          شماره موبایل
          <TextInput dir="ltr" value={phone} onChange={(e) => { setPhone(e.target.value); setVerifiedPhone(""); setOtpSent(false); setDevCode(""); }} className="mt-1.5 w-full text-left font-num outline-none" placeholder="09xxxxxxxxx" autoComplete="tel" inputMode="tel" />
        </label>
      </div>

      {Boolean(verifiedPhone) && verifiedPhone === phone ? (
        <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-3 py-3 text-xs font-bold text-success"><Icon name="TickCircle" size={18} />شماره موبایل تأیید شده است</div>
      ) : otpSent ? (
        <div className="space-y-3 rounded-2xl border border-base-300 bg-base-200/60 p-4">
          <label className="block text-xs font-semibold leading-6 text-base-content">کد تأیید ارسال‌شده به <span dir="ltr" className="font-num">{phone}</span>
            <TextInput inputMode="numeric" dir="ltr" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} className="mt-2 w-full text-center text-xl tracking-[.5em] font-num outline-none" placeholder="------" />
          </label>
          {devCode && <p className="text-center text-[11px] text-warning">کد آزمایشی: <b className="font-num">{devCode}</b></p>}
          <div className="flex gap-2">
            <button type="button" onClick={verifyOtp} disabled={loading || otp.length !== 6} className="flex-1 rounded-xl bg-success px-3 py-3 text-xs font-bold text-white disabled:opacity-40">تأیید و ادامه</button>
            <button type="button" onClick={sendOtp} disabled={loading || resendSeconds > 0} className="rounded-xl border border-base-300 bg-base-100 px-3 py-3 text-xs font-bold text-base-content/70 disabled:opacity-40">{resendSeconds > 0 ? `${toFa(resendSeconds)} ثانیه` : "ارسال دوباره"}</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={sendOtp} disabled={loading || !phone} className="w-full rounded-xl border border-success/30 bg-success/10 px-3 py-3 text-xs font-bold text-success transition hover:bg-success/10 disabled:opacity-40">ارسال کد یکبارمصرف برای تأیید موبایل</button>
      )}

      <div className="rounded-2xl border border-base-300 p-4">
        <div className="mb-3 flex items-center justify-between gap-2"><div className="text-xs font-extrabold text-base-content">خلاصه هزینه</div>{quote?.requiresApproval ? <span className="rounded-full bg-warning/10 px-2 py-1 text-[10px] font-bold text-warning">پرداخت پس از تأیید میزبان</span> : null}</div>
        {quoteLoading ? <div className="animate-pulse rounded-lg bg-base-200 py-5 text-center text-xs text-base-content/60">در حال بررسی قیمت و ظرفیت تاریخ‌ها…</div> : quote ? <>
          <div className="flex items-center justify-between text-xs text-base-content/70"><span>{toFa(quote.nights)} شب اقامت</span><span className="font-num text-base-content">{formatPrice(quote.total)}</span></div>
          <div className="mt-3 flex items-center justify-between border-t border-dashed border-base-300 pt-3"><span className="text-xs font-bold text-base-content">مبلغ اقامت</span><span className="text-xl font-black text-success font-num">{formatPrice(quote.total)}</span></div>
          {quote.amountDueNow < quote.total ? <div className="mt-3 flex items-center justify-between rounded-xl bg-success/10 px-3 py-2 text-xs"><span className="font-bold text-success">پرداخت آنلاین{quote.requiresApproval ? " پس از تأیید" : ""}</span><b className="font-num text-success">{formatPrice(quote.amountDueNow)}</b></div> : null}
          <p className="mt-2 text-[10px] leading-5 text-base-content/60">قیمت بر اساس تقویم همین اقامتگاه محاسبه شده و هنگام ثبت نهایی دوباره کنترل می‌شود.</p>
        </> : <p className="rounded-lg bg-base-200/60 p-3 text-center text-xs text-base-content/60">تاریخ ورود و خروج را انتخاب کنید تا مبلغ و ظرفیت بررسی شود.</p>}
        {quoteError ? <p role="alert" className="mt-3 rounded-lg bg-error/10 p-3 text-xs leading-5 text-error">{quoteError}</p> : null}
      </div>

      {error ? <div className="mt-2 rounded-lg bg-error/10 p-2 text-xs text-error">{error}</div> : null}
      <div className="flex gap-2 rounded-xl bg-base-200/60 p-3 text-[11px] leading-5 text-base-content/60"><Icon name="Lock1" size={17} className="shrink-0 text-success" />شماره موبایل تأیید می‌شود. پرداخت آنلاین پس از تأیید میزبان یا برای رزرو فوری انجام خواهد شد.</div>

      <button
        onClick={submit}
        disabled={name.trim().length < 2 || !checkIn || !checkOut || nights === 0 || loading || quoteLoading || !quote || quote.nights !== nights || quote.checkIn !== checkIn || quote.checkOut !== checkOut || !!quoteError || !verifiedPhone || verifiedPhone !== phone}
        className="w-full rounded-xl bg-success py-3.5 text-sm font-extrabold text-white shadow-lg shadow-success/10 transition hover:bg-success disabled:cursor-not-allowed disabled:opacity-40"
      >
        {loading ? "در حال بررسی درخواست…" : quoteLoading ? "در حال بررسی تاریخ و قیمت…" : quote?.requiresApproval ? "ارسال درخواست برای میزبان" : "ادامه و پرداخت امن"}
      </button>
      <p className="text-center text-[10px] leading-5 text-base-content/65">درخواست شما پس از تکمیل اطلاعات برای میزبان ارسال می‌شود.</p>
      </div>
    </div>
  );
}

function OfferValidityLabel({ expiresAt }: { expiresAt: string | null }) {
  const [label, setLabel] = useState(expiresAt ? "…" : "بدون محدودیت زمانی");
  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => {
      const ms = new Date(expiresAt).getTime() - Date.now();
      if (ms <= 0) { setLabel("منقضی شده"); return; }
      const h = Math.floor(ms / 3600000);
      const m = Math.floor((ms % 3600000) / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      setLabel(h > 0 ? `${toFa(h)}:${toFa(String(m).padStart(2, "0"))}:${toFa(String(s).padStart(2, "0"))}` : `${toFa(m)}:${toFa(String(s).padStart(2, "0"))}`);
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [expiresAt]);
  return <>{label}</>;
}

function formatJalaliLabel(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  return Number.isFinite(+d) ? formatJalali(d) : isoDate;
}
