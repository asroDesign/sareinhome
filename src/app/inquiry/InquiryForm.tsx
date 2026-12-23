"use client";

import { Icon } from "@/components/Icon";
import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { formatPrice, toFa } from "@/lib/format";
import { JalaliRangePicker } from "@/components/JalaliDatePicker";
import { CurrencyInput } from "@/components/CurrencyInput";
import { propertyHref } from "@/lib/property-url";
import { Field, SelectInput, TextInput } from "@/components/forms";

type City = { id: number; name: string; provinceName: string };
type Response = {
  resp: { id: number; propertyId: number; offerPrice: number; message: string | null; status: string; expiresAt: string | null; createdAt: string };
  prop: { id: number; slug: string; title: string; coverImage: string | null; area: number | null; rooms: number | null; dailyPrice: number | null } | null;
};

function useCountdown(targetIso: string | null): string {
  const [label, setLabel] = useState("");
  useEffect(() => {
    if (!targetIso) return;
    const tick = () => {
      const ms = new Date(targetIso).getTime() - Date.now();
      if (ms <= 0) { setLabel("پایان یافته"); return; }
      const m = Math.floor(ms / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      setLabel(`${toFa(m)}:${toFa(String(s).padStart(2, "0"))}`);
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [targetIso]);
  return label;
}

export default function InquiryForm({ cities }: { cities: City[] }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [devCode, setDevCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);
  const [cityId, setCityId] = useState(cities[0]?.id ?? 0);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  const [budget, setBudget] = useState(0);
  const [needs, setNeeds] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [inquiryId, setInquiryId] = useState<number | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [windowClosed, setWindowClosed] = useState(false);
  const [notified, setNotified] = useState(0);
  const [availableListings, setAvailableListings] = useState(0);
  const [smsMode, setSmsMode] = useState<"sandbox" | "provider">("sandbox");
  const [smsLogged, setSmsLogged] = useState(0);
  const [notificationsCreated, setNotificationsCreated] = useState(0);
  const [responses, setResponses] = useState<Response[]>([]);
  const [polling, setPolling] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include", cache: "no-store" }).then((r) => r.json()).then((d) => {
      if (d.ok && d.user?.isVerified && d.user.phone) {
        setPhone(d.user.phone); setName(d.user.name ?? ""); setVerifiedPhone(d.user.phone);
      }
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!otpSent || resendSeconds <= 0) return;
    const timer = window.setInterval(() => setResendSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [otpSent, resendSeconds]);

  useEffect(() => {
    if (!inquiryId || !polling) return;
    const stream = new EventSource(`/api/inquiries/stream?id=${inquiryId}`);
    const onResponses = (event: MessageEvent<string>) => {
      try {
        const d = JSON.parse(event.data);
        setResponses(d.responses ?? []);
        if (d.status === "expired" || d.remainingMs <= 0) setWindowClosed(true);
        setError("");
      }
      catch { setError("دریافت پاسخ‌ها ناموفق بود."); }
    };
    const onExpired = () => { setWindowClosed(true); setPolling(false); stream.close(); };
    const onError = () => setError("اتصال بلادرنگ قطع شد؛ برای تلاش دوباره روی به‌روزرسانی بزنید.");
    stream.addEventListener("responses", onResponses as EventListener);
    stream.addEventListener("expired", onExpired as EventListener);
    stream.addEventListener("stream-error", onError as EventListener);
    stream.addEventListener("end", () => { stream.close(); setPolling(false); });
    stream.onerror = onError;
    const timeout = window.setTimeout(() => { stream.close(); setPolling(false); }, 20 * 60 * 1000);
    return () => { stream.close(); window.clearTimeout(timeout); };
  }, [inquiryId, polling]);

  const sendOtp = async () => {
    setLoading(true); setError("");
    try {
      const r = await fetch("/api/auth/request-otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone }) });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error ?? "ارسال کد تأیید ناموفق بود.");
      setOtpSent(true); setOtp(""); setDevCode(d.devCode ?? ""); setResendSeconds(60);
    } catch (e) { setError(e instanceof Error ? e.message : "ارسال کد تأیید ناموفق بود."); }
    finally { setLoading(false); }
  };

  const verifyOtp = async () => {
    setLoading(true); setError("");
    try {
      const r = await fetch("/api/auth/verify-otp", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ phone, code: otp }) });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error ?? "کد تأیید نادرست است.");
      const me = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" }).then((x) => x.json());
      if (!me.ok || !me.user?.isVerified) throw new Error("نشست تأیید شماره ایجاد نشد؛ دوباره تلاش کنید.");
      setPhone(me.user.phone); setName(me.user.name === "کاربر جدید" ? name : me.user.name); setVerifiedPhone(me.user.phone); setOtpSent(false); setDevCode("");
    } catch (e) { setError(e instanceof Error ? e.message : "تأیید شماره ناموفق بود."); }
    finally { setLoading(false); }
  };

  const submit = async () => {
    setLoading(true); setError("");
    try {
      const r = await fetch("/api/inquiries", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ requesterName: name, requesterPhone: phone, cityId, checkIn, checkOut, guests, budget: budget || undefined, needs: needs || undefined }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error ?? "ثبت استعلام ناموفق بود.");
      setInquiryId(d.id); setExpiresAt(d.expiresAt ?? null); setWindowClosed(false);
      setNotified(d.notified); setAvailableListings(d.availableListings ?? 0);
      setSmsMode(d.smsMode); setSmsLogged(d.smsLogged ?? 0); setNotificationsCreated(d.notificationsCreated ?? 0); setPolling(true);
    } catch (e) { setError(e instanceof Error ? e.message : "ثبت استعلام ناموفق بود."); }
    finally { setLoading(false); }
  };

  if (inquiryId) return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-box border border-primary/30 bg-base-100 shadow-sm">
        <div className="bg-primary px-6 py-7 text-white sm:px-8">
          <div className="text-xs font-semibold text-primary">استعلام شما ثبت شد</div>
          <h2 className="mt-1 text-xl font-semibold">درخواست برای میزبان‌های دارای ظرفیت ارسال شد</h2>
          <p className="mt-2 text-sm leading-7 text-primary">کد پیگیری <b className="font-num">#{toFa(inquiryId)}</b> · {toFa(availableListings)} اقامتگاه مناسب در این بازه پیدا شد و به {toFa(notified)} میزبان یکتا اطلاع داده شد.</p>
        </div>
        <div className="grid gap-3 p-5 sm:grid-cols-3">
          <DeliveryStat label="اعلان داخل سامانه" value={`${toFa(notificationsCreated)} میزبان`} />
          <DeliveryStat label={smsMode === "sandbox" ? "پیامک ثبت‌شده در حالت آزمایشی" : "پیامک پذیرفته‌شده توسط سرویس"} value={`${toFa(smsLogged)} پیامک`} />
          <div className="rounded-box bg-base-200/60 p-4 text-xs leading-6 text-base-content/70">{smsMode === "sandbox" ? "تنظیمات اتصال پیامک فعال نیست؛ پیام‌ها فقط در گزارش آزمایشی ثبت می‌شوند." : "وضعیت پیامک بر اساس پاسخ سرویس پیامکی گزارش شده است."}</div>
        </div>
      </section>

      {windowClosed ? (
        <section className="rounded-box border border-warning/30 bg-warning/10 p-5 text-sm font-medium leading-7 text-warning">
          مهلت ۲۰ دقیقه‌ای دریافت پاسخ پایان یافته است. پیشنهادهای ثبت‌شده تا پایان زمان تعیین‌شده توسط میزبان همچنان قابل رزرو هستند.
        </section>
      ) : (
        <section className="flex items-center justify-between rounded-box border border-warning/30 bg-warning/10 px-5 py-3 text-sm font-medium text-warning">
          <span>مهلت دریافت پاسخ میزبان‌ها:</span>
          <span className="font-num"><InquiryCountdownLabel expiresAt={expiresAt} /></span>
        </section>
      )}

      <section className="rounded-box shadow-md bg-base-100 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="font-semibold text-base-content">پیشنهادهای میزبان‌ها</h3><p className="mt-1 text-xs text-base-content/60">{windowClosed ? "پاسخ جدیدی ثبت نمی‌شود." : polling ? "اتصال بلادرنگ فعال است؛ پاسخ تازه بلافاصله نمایش داده می‌شود." : "برای بررسی پاسخ‌های جدید، دوباره به‌روزرسانی کنید."}</p></div>
          <div className="flex gap-2">{!windowClosed ? <button type="button" onClick={() => { setPolling(true); }} className="btn btn-secondary btn-outline btn-sm">به‌روزرسانی پاسخ‌ها</button> : null}<Link href="/daily" className="btn btn-primary btn-sm">دیدن اقامتگاه‌ها</Link></div>
        </div>
        {responses.length === 0 ? <div className="mt-5 rounded-box border border-dashed border-base-300 bg-base-200/60 px-5 py-10 text-center"><div className="font-medium text-base-content">هنوز پیشنهادی ثبت نشده</div><p className="mt-1 text-xs text-base-content/60">با دریافت پیشنهاد، قیمت و مشخصات اقامتگاه در همین صفحه نمایش داده می‌شود.</p></div> : (
          <div className="mt-5 grid gap-3">{responses.map((item) => <article key={item.resp.id} className="flex flex-col gap-4 rounded-box border border-base-300 p-3 sm:flex-row sm:items-center">
            {item.prop?.coverImage ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.prop.coverImage} alt={item.prop.title} className="h-40 w-full rounded-box object-cover sm:h-24 sm:w-32" />
              </>
            ) : <div className="grid h-40 w-full place-items-center rounded-box bg-base-200 text-sm text-base-content/65 sm:h-24 sm:w-32">تصویر اقامتگاه</div>}
            <div className="min-w-0 flex-1"><h4 className="truncate text-sm font-semibold text-base-content">{item.prop?.title ?? "اقامتگاه"}</h4><p className="mt-1 text-xs leading-6 text-base-content/60">{item.resp.message || "پیشنهاد میزبان برای تاریخ انتخابی شما"}</p><div className="mt-2 text-xs text-base-content/60">{item.prop?.area ? `${toFa(item.prop.area)} متر` : ""}{item.prop?.rooms ? ` · ${toFa(item.prop.rooms)} اتاق` : ""}</div></div>
            <div className="flex items-center justify-between gap-3 sm:block sm:text-left">
              <div className="text-sm font-semibold text-primary font-num">{formatPrice(item.resp.offerPrice)} <span className="text-2xs font-semibold">/ شب</span></div>
              {item.resp.expiresAt ? <div className="mt-1 text-2xs text-base-content/60">اعتبار پیشنهاد: <span className="font-num"><OfferCountdownLabel expiresAt={item.resp.expiresAt} status={item.resp.status} /></span></div> : null}
              {item.prop ? <ReserveAction item={item} /> : null}
            </div>
          </article>)}</div>
        )}
      </section>
      {error && <p role="alert" className="rounded-box bg-error/10 p-3 text-xs text-error">{error}</p>}
    </div>
  );

  return (
    <div className="overflow-hidden rounded-box shadow-md bg-base-100">
      <div className="bg-primary p-5 text-white sm:p-7"><div className="text-xs font-medium text-white/80">درخواست رایگان، دریافت پیشنهاد از میزبان‌ها</div><h2 className="mt-1 text-xl font-semibold">اقامتگاه مناسب سفرتان را پیدا کنید</h2><p className="mt-2 max-w-2xl text-xs leading-6 text-white/80">با ثبت تاریخ و ظرفیت، درخواست به میزبانانی می‌رسد که اقامتگاه‌شان برای این بازه قابل رزرو است.</p></div>
      <div className="space-y-6 p-5 sm:p-7">
        <section><SectionTitle number="۱" title="جزئیات سفر" /><div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="شهر مقصد"><SelectInput value={cityId} onChange={(e) => setCityId(Number(e.target.value))} required><option value={0}>انتخاب شهر</option>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}، {c.provinceName}</option>)}</SelectInput></Field>
          <div><div className="mb-1 text-xs text-base-content">تعداد مهمان</div><div className="input flex w-full items-center justify-between px-1"><button type="button" aria-label="کاهش مهمان" onClick={() => setGuests((g) => Math.max(1, g - 1))} className={countButton}><Icon name="Minus" size={16} /></button><span className="text-sm font-medium text-base-content">{toFa(guests)} نفر</span><button type="button" aria-label="افزایش مهمان" onClick={() => setGuests((g) => Math.min(20, g + 1))} className={countButton}><Icon name="Add" size={16} /></button></div></div>
          <div className="sm:col-span-2"><div className="mb-1 text-xs text-base-content">تاریخ ورود و خروج</div><div><JalaliRangePicker from={checkIn} to={checkOut} onChange={(f, t) => { setCheckIn(f); setCheckOut(t); }} /></div></div>
        </div></section>

        <section><SectionTitle number="۲" title="بودجه و امکانات دلخواه" /><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="بودجهٔ هر شب (تومان)"><CurrencyInput value={budget} onValueChange={(value) => setBudget(Math.max(0, value))} placeholder="اختیاری" className="font-num" /></Field><Field label="امکانات مورد نیاز"><TextInput value={needs} maxLength={1000} onChange={(e) => setNeeds(e.target.value)} placeholder="مثلاً استخر، نزدیک دریا، پارکینگ" /></Field></div></section>

        <section><SectionTitle number="۳" title="اطلاعات تماس و تأیید شماره" /><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="نام و نام خانوادگی"><TextInput value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="نام مسافر" /></Field><Field label="شماره موبایل"><TextInput dir="ltr" value={phone} onChange={(e) => { setPhone(e.target.value); setVerifiedPhone(""); setOtpSent(false); setDevCode(""); }} autoComplete="tel" inputMode="tel" placeholder="09xxxxxxxxx" className="text-left font-num" /></Field></div>
          {Boolean(verifiedPhone) && verifiedPhone === phone ? <div className="mt-3 rounded-box border border-success/30 bg-success/10 px-4 py-3 text-xs font-medium text-success">شماره موبایل با موفقیت تأیید شد.</div> : otpSent ? <div className="mt-3 space-y-3 rounded-box bg-base-200/60 p-4"><Field label={`کد یکبارمصرف ارسال‌شده به ${phone}`}><TextInput dir="ltr" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="------" className="text-center text-lg tracking-[.45em] font-num" /></Field>{devCode && <p className="text-center text-xs text-warning">کد آزمایشی: <b className="font-num">{devCode}</b></p>}<div className="flex gap-2"><button type="button" onClick={verifyOtp} disabled={loading || otp.length !== 6} className="btn btn-success btn-sm flex-1">تأیید شماره</button><button type="button" onClick={sendOtp} disabled={loading || resendSeconds > 0} className="btn btn-secondary btn-outline btn-sm">{resendSeconds ? `${toFa(resendSeconds)} ثانیه` : "ارسال دوباره"}</button></div></div> : <button type="button" onClick={sendOtp} disabled={loading || !phone} className="btn btn-primary btn-soft mt-3 w-full">ارسال کد یکبارمصرف</button>}
        </section>

        {error && <p role="alert" className="rounded-box bg-error/10 p-3 text-xs text-error">{error}</p>}
        <button type="button" onClick={submit} disabled={loading || !cityId || name.trim().length < 2 || !checkIn || !checkOut || !verifiedPhone || verifiedPhone !== phone} className="btn btn-primary btn-lg w-full">{loading ? "در حال ثبت درخواست…" : "ثبت درخواست و دریافت پیشنهاد"}</button>
        <p className="text-center text-xs leading-5 text-base-content/65">شماره شما پس از تأیید برای میزبانان منتخب ارسال می‌شود. ثبت استعلام هزینه‌ای ندارد.</p>
      </div>
    </div>
  );
}

const countButton = "grid h-7 w-7 place-items-center rounded-field bg-primary/10 text-primary hover:bg-primary/20";

function SectionTitle({ number, title }: { number: string; title: string }) {
  return <div className="flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{toFa(number)}</span><h3 className="text-sm font-semibold text-base-content">{title}</h3></div>;
}


function ReserveAction({ item }: { item: Response }) {
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!item.resp.expiresAt) return;
    const check = () => setExpired(new Date(item.resp.expiresAt!).getTime() <= Date.now());
    check();
    const t = window.setInterval(check, 5000);
    return () => window.clearInterval(t);
  }, [item.resp.expiresAt]);
  if (item.resp.status === "accepted") return <span className="mt-2 inline-flex rounded-box bg-base-200 px-4 py-2 text-xs font-medium text-base-content/60">رزرو انجام شده</span>;
  if (item.resp.status !== "offered" || expired) return <span className="mt-2 inline-flex rounded-box bg-base-200 px-4 py-2 text-xs font-medium text-base-content/60">پیشنهاد منقضی شده</span>;
  return <Link href={`${propertyHref(item.prop!.slug)}?inquiryResponse=${item.resp.id}`} className="btn btn-primary btn-sm mt-2">مشاهده و رزرو</Link>;
}

function InquiryCountdownLabel({ expiresAt }: { expiresAt: string | null }) {
  const label = useCountdown(expiresAt);
  return <>{label || "…"}</>;
}

function OfferCountdownLabel({ expiresAt, status }: { expiresAt: string; status: string }) {
  const label = useCountdown(status === "offered" ? expiresAt : null);
  if (status === "accepted") return <>رزرو شده</>;
  if (status !== "offered") return <>منقضی شده</>;
  return <>{label || "…"}</>;
}

function DeliveryStat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-box bg-base-200 p-4"><div className="text-xs text-base-content/65">{label}</div><div className="mt-1 text-sm font-semibold text-base-content">{value}</div></div>;
}
