"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { formatPrice, toFa } from "@/lib/format";
import { JalaliRangePicker } from "@/components/JalaliDatePicker";
import { CurrencyInput } from "@/components/CurrencyInput";
import { propertyHref } from "@/lib/property-url";

type City = { id: number; name: string; provinceName: string };
type Response = {
  resp: { id: number; propertyId: number; offerPrice: number; message: string | null; status: string };
  prop: { id: number; slug: string; title: string; coverImage: string | null; area: number | null; rooms: number | null; dailyPrice: number | null } | null;
};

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
      try { setResponses(JSON.parse(event.data).responses ?? []); setError(""); }
      catch { setError("دریافت پاسخ‌ها ناموفق بود."); }
    };
    const onError = () => setError("اتصال بلادرنگ قطع شد؛ برای تلاش دوباره روی به‌روزرسانی بزنید.");
    stream.addEventListener("responses", onResponses as EventListener);
    stream.addEventListener("stream-error", onError as EventListener);
    stream.addEventListener("end", () => { stream.close(); setPolling(false); });
    stream.onerror = onError;
    const timeout = window.setTimeout(() => { stream.close(); setPolling(false); }, 10 * 60 * 1000);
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
      setInquiryId(d.id); setNotified(d.notified); setAvailableListings(d.availableListings ?? 0);
      setSmsMode(d.smsMode); setSmsLogged(d.smsLogged ?? 0); setNotificationsCreated(d.notificationsCreated ?? 0); setPolling(true);
    } catch (e) { setError(e instanceof Error ? e.message : "ثبت استعلام ناموفق بود."); }
    finally { setLoading(false); }
  };

  if (inquiryId) return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-sm">
        <div className="bg-emerald-800 px-6 py-7 text-white sm:px-8">
          <div className="text-xs font-semibold text-emerald-200">استعلام شما ثبت شد</div>
          <h2 className="mt-1 text-xl font-black">درخواست برای میزبان‌های دارای ظرفیت ارسال شد</h2>
          <p className="mt-2 text-sm leading-7 text-emerald-100">کد پیگیری <b className="font-num">#{toFa(inquiryId)}</b> · {toFa(availableListings)} اقامتگاه مناسب در این بازه پیدا شد و به {toFa(notified)} میزبان یکتا اطلاع داده شد.</p>
        </div>
        <div className="grid gap-3 p-5 sm:grid-cols-3">
          <DeliveryStat label="اعلان داخل سامانه" value={`${toFa(notificationsCreated)} میزبان`} />
          <DeliveryStat label={smsMode === "sandbox" ? "پیامک ثبت‌شده در حالت آزمایشی" : "پیامک پذیرفته‌شده توسط سرویس"} value={`${toFa(smsLogged)} پیامک`} />
          <div className="rounded-2xl bg-slate-50 p-4 text-xs leading-6 text-slate-600">{smsMode === "sandbox" ? "تنظیمات اتصال پیامک فعال نیست؛ پیام‌ها فقط در گزارش آزمایشی ثبت می‌شوند." : "وضعیت پیامک بر اساس پاسخ سرویس پیامکی گزارش شده است."}</div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="font-extrabold text-slate-900">پیشنهادهای میزبان‌ها</h3><p className="mt-1 text-xs text-slate-500">{polling ? "اتصال بلادرنگ فعال است؛ پاسخ تازه بلافاصله نمایش داده می‌شود." : "برای بررسی پاسخ‌های جدید، دوباره به‌روزرسانی کنید."}</p></div>
          <div className="flex gap-2"><button type="button" onClick={() => { setPolling(true); }} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">به‌روزرسانی پاسخ‌ها</button><Link href="/daily" className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white">دیدن اقامتگاه‌ها</Link></div>
        </div>
        {responses.length === 0 ? <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center"><div className="font-bold text-slate-700">هنوز پیشنهادی ثبت نشده</div><p className="mt-1 text-xs text-slate-500">با دریافت پیشنهاد، قیمت و مشخصات اقامتگاه در همین صفحه نمایش داده می‌شود.</p></div> : (
          <div className="mt-5 grid gap-3">{responses.map((item) => <article key={item.resp.id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 p-3 sm:flex-row sm:items-center">
            {item.prop?.coverImage ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.prop.coverImage} alt={item.prop.title} className="h-40 w-full rounded-xl object-cover sm:h-24 sm:w-32" />
              </>
            ) : <div className="grid h-40 w-full place-items-center rounded-xl bg-slate-100 text-sm text-slate-400 sm:h-24 sm:w-32">تصویر اقامتگاه</div>}
            <div className="min-w-0 flex-1"><h4 className="truncate text-sm font-extrabold text-slate-900">{item.prop?.title ?? "اقامتگاه"}</h4><p className="mt-1 text-xs leading-6 text-slate-500">{item.resp.message || "پیشنهاد میزبان برای تاریخ انتخابی شما"}</p><div className="mt-2 text-xs text-slate-500">{item.prop?.area ? `${toFa(item.prop.area)} متر` : ""}{item.prop?.rooms ? ` · ${toFa(item.prop.rooms)} اتاق` : ""}</div></div>
            <div className="flex items-center justify-between gap-3 sm:block sm:text-left"><div className="text-sm font-black text-emerald-800 font-num">{formatPrice(item.resp.offerPrice)} <span className="text-[10px] font-semibold">/ شب</span></div>{item.prop && <Link href={propertyHref(item.prop.slug)} className="mt-2 inline-flex rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white">مشاهده و رزرو</Link>}</div>
          </article>)}</div>
        )}
      </section>
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
    </div>
  );

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5">
      <div className="bg-slate-950 p-5 text-white sm:p-7"><div className="text-xs font-semibold text-emerald-300">درخواست رایگان، دریافت پیشنهاد از میزبان‌ها</div><h2 className="mt-1 text-xl font-black">اقامتگاه مناسب سفرتان را پیدا کنید</h2><p className="mt-2 max-w-2xl text-xs leading-6 text-slate-300">با ثبت تاریخ و ظرفیت، درخواست به میزبانانی می‌رسد که اقامتگاه‌شان برای این بازه قابل رزرو است.</p></div>
      <div className="space-y-6 p-5 sm:p-7">
        <section><SectionTitle number="۱" title="جزئیات سفر" /><div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="شهر مقصد"><select value={cityId} onChange={(e) => setCityId(Number(e.target.value))} className={inputClass} required><option value={0}>انتخاب شهر</option>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}، {c.provinceName}</option>)}</select></Field>
          <div><div className="mb-2 text-xs font-bold text-slate-700">تعداد مهمان</div><div className="flex items-center justify-between rounded-xl border border-slate-200 p-2"><button type="button" aria-label="کاهش مهمان" onClick={() => setGuests((g) => Math.max(1, g - 1))} className={countButton}>−</button><span className="text-sm font-bold text-slate-800">{toFa(guests)} نفر</span><button type="button" aria-label="افزایش مهمان" onClick={() => setGuests((g) => Math.min(20, g + 1))} className={countButton}>+</button></div></div>
          <div className="sm:col-span-2"><div className="mb-2 text-xs font-bold text-slate-700">تاریخ ورود و خروج</div><div className="rounded-2xl border border-slate-200 p-3"><JalaliRangePicker from={checkIn} to={checkOut} onChange={(f, t) => { setCheckIn(f); setCheckOut(t); }} /></div></div>
        </div></section>

        <section><SectionTitle number="۲" title="بودجه و امکانات دلخواه" /><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="بودجهٔ هر شب (تومان)"><CurrencyInput value={budget} onValueChange={(value) => setBudget(Math.max(0, value))} placeholder="اختیاری" className={`${inputClass} font-num`} /></Field><Field label="امکانات مورد نیاز"><input value={needs} maxLength={1000} onChange={(e) => setNeeds(e.target.value)} placeholder="مثلاً استخر، نزدیک دریا، پارکینگ" className={inputClass} /></Field></div></section>

        <section><SectionTitle number="۳" title="اطلاعات تماس و تأیید شماره" /><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="نام و نام خانوادگی"><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="نام مسافر" className={inputClass} /></Field><Field label="شماره موبایل"><input dir="ltr" value={phone} onChange={(e) => { setPhone(e.target.value); setVerifiedPhone(""); setOtpSent(false); setDevCode(""); }} autoComplete="tel" inputMode="tel" placeholder="09xxxxxxxxx" className={`${inputClass} text-left font-num`} /></Field></div>
          {Boolean(verifiedPhone) && verifiedPhone === phone ? <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">شماره موبایل با موفقیت تأیید شد.</div> : otpSent ? <div className="mt-3 space-y-3 rounded-2xl bg-slate-50 p-4"><Field label={`کد یکبارمصرف ارسال‌شده به ${phone}`}><input dir="ltr" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="------" className={`${inputClass} text-center text-lg tracking-[.45em] font-num`} /></Field>{devCode && <p className="text-center text-[11px] text-amber-700">کد آزمایشی: <b className="font-num">{devCode}</b></p>}<div className="flex gap-2"><button type="button" onClick={verifyOtp} disabled={loading || otp.length !== 6} className="flex-1 rounded-xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white disabled:opacity-40">تأیید شماره</button><button type="button" onClick={sendOtp} disabled={loading || resendSeconds > 0} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-600 disabled:opacity-40">{resendSeconds ? `${toFa(resendSeconds)} ثانیه` : "ارسال دوباره"}</button></div></div> : <button type="button" onClick={sendOtp} disabled={loading || !phone} className="mt-3 w-full rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 disabled:opacity-40">ارسال کد یکبارمصرف</button>}
        </section>

        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
        <button type="button" onClick={submit} disabled={loading || !cityId || name.trim().length < 2 || !checkIn || !checkOut || !verifiedPhone || verifiedPhone !== phone} className="w-full rounded-xl bg-emerald-700 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40">{loading ? "در حال ثبت درخواست…" : "ثبت درخواست و دریافت پیشنهاد"}</button>
        <p className="text-center text-[11px] leading-5 text-slate-400">شماره شما پس از تأیید برای میزبانان منتخب ارسال می‌شود. ثبت استعلام هزینه‌ای ندارد.</p>
      </div>
    </div>
  );
}

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";
const countButton = "grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-lg font-bold text-slate-700 hover:bg-slate-200";

function SectionTitle({ number, title }: { number: string; title: string }) {
  return <div className="flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-100 text-xs font-black text-emerald-800">{toFa(number)}</span><h3 className="text-sm font-extrabold text-slate-900">{title}</h3></div>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="mb-2 block text-xs font-bold text-slate-700">{label}</span>{children}</label>;
}

function DeliveryStat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl bg-slate-50 p-4"><div className="text-[11px] text-slate-500">{label}</div><div className="mt-1 text-sm font-extrabold text-slate-900">{value}</div></div>;
}
