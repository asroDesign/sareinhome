"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice, toFa } from "@/lib/format";

export type MyBooking = {
  id: number; guestName: string; checkIn: string; checkOut: string; nights: number; guestCount: number; carCount: number;
  total: number; amountDueNow: number; remainingAtProperty: number; status: string; paymentStatus: string;
  reservationCode: string | null; propTitle: string | null; propSlug: string | null; propCover: string | null; createdAt: string;
};

export function MyBookingsClient({ rows }: { rows: MyBooking[] }) {
  const upcoming = rows.filter((b) => b.status !== "cancelled").length;
  return <main className="mx-auto max-w-5xl space-y-6" dir="rtl">
    <header className="overflow-hidden rounded-3xl bg-slate-950 px-6 py-7 text-white sm:px-8">
      <div className="text-xs font-bold text-emerald-300">سفرهای شما در یک نگاه</div><h1 className="mt-1 text-2xl font-black">رزروهای من</h1>
      <p className="mt-2 text-sm text-slate-300">مدیریت رزرو، پیگیری پرداخت و دریافت ووچر اقامت</p>
      <div className="mt-5 flex gap-3"><Stat label="همه رزروها" value={rows.length} /><Stat label="سفرهای فعال" value={upcoming} /></div>
    </header>
    {!rows.length ? <section className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center"><div className="text-lg font-extrabold text-slate-800">هنوز رزروی ثبت نکرده‌اید</div><p className="mt-2 text-sm text-slate-500">اقامتگاه مناسب سفرتان را پیدا کنید.</p><Link href="/daily" className="mt-5 inline-flex rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white">جست‌وجوی اقامتگاه‌ها</Link></section> :
      <div className="space-y-4">{rows.map((b) => <BookingCard key={b.id} row={b} />)}</div>}
  </main>;
}

function BookingCard({ row: b }: { row: MyBooking }) {
  const [printing, setPrinting] = useState(false);
  const paid = b.paymentStatus === "paid";
  const printVoucher = () => { setPrinting(true); window.setTimeout(() => { window.print(); window.setTimeout(() => setPrinting(false), 400); }, 50); };
  return <article className={`booking-card overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm ${printing ? "printing" : ""}`}>
    <div className="grid md:grid-cols-[220px_1fr]">
      <div className="relative h-48 bg-slate-100 md:h-full md:min-h-56">
        {b.propCover ? <>
          <span className="sr-only">تصویر {b.propTitle ?? "اقامتگاه"}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.propCover} alt={b.propTitle ?? "اقامتگاه"} className="h-full w-full object-cover" />
        </> : <div className="grid h-full place-items-center text-sm text-slate-400">تصویر اقامتگاه</div>}
        <div className="absolute right-3 top-3"><Status status={b.status} /></div>
      </div>
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-[11px] text-slate-500">رزرو شماره {toFa(b.id)}</div>{b.propSlug ? <Link href={`/properties/${b.propSlug}`} className="mt-1 block text-lg font-black text-slate-900 hover:text-emerald-700">{b.propTitle}</Link> : <h2 className="mt-1 text-lg font-black">اقامتگاه</h2>}</div><div className="text-left"><div className="text-lg font-black text-slate-900 font-num">{formatPrice(b.total)}</div><div className={`mt-1 text-[11px] font-bold ${paid ? "text-emerald-700" : "text-amber-700"}`}>{paid ? "پرداخت آنلاین انجام شده" : "پرداخت تکمیل نشده"}</div></div></div>
        <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-xs sm:grid-cols-4"><Fact label="ورود" value={b.checkIn} /><Fact label="خروج" value={b.checkOut} /><Fact label="مدت اقامت" value={`${toFa(b.nights)} شب`} /><Fact label="مهمان‌ها" value={`${toFa(b.guestCount)} نفر`} /></div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">{b.remainingAtProperty ? `پرداخت در محل: ${formatPrice(b.remainingAtProperty)}` : `ثبت درخواست: ${b.createdAt}`}</div>
          {paid && b.reservationCode ? <button onClick={printVoucher} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-800">چاپ ووچر</button> : null}
        </div>
        {paid && b.reservationCode ? <div className="voucher-print mt-5 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200 pb-4"><div><div className="text-[11px] font-bold text-emerald-800">ووچر رزرو اقامتگاه</div><h2 className="mt-1 text-lg font-black text-slate-900">{b.propTitle ?? "اقامتگاه"}</h2></div><div className="text-center"><div className="text-[10px] text-slate-500">کد پذیرش</div><div className="mt-1 rounded-lg bg-white px-3 py-2 font-mono text-xl font-black tracking-[.2em] text-slate-900">{b.reservationCode}</div></div></div>
          <div className="grid grid-cols-2 gap-3 pt-4 text-xs sm:grid-cols-4"><Fact label="نام مهمان" value={b.guestName} /><Fact label="ورود" value={b.checkIn} /><Fact label="خروج" value={b.checkOut} /><Fact label="تعداد مهمان" value={`${toFa(b.guestCount)} نفر`} /></div>
          <p className="mt-4 text-[10px] leading-6 text-slate-500">این ووچر را هنگام ورود به میزبان ارائه دهید. کد پذیرش فقط برای همین رزرو معتبر است.</p>
        </div> : null}
      </div>
    </div>
    <style jsx global>{`@media print { body * { visibility:hidden!important } .booking-card.printing .voucher-print,.booking-card.printing .voucher-print * {visibility:visible!important} .booking-card.printing .voucher-print {position:absolute;inset:10mm;width:calc(100% - 20mm);background:white!important;border:1px solid #aaa!important;padding:12mm!important} @page {size:A4;margin:0} }`}</style>
  </article>;
}
function Stat({ label, value }: { label: string; value: number }) { return <div className="rounded-xl bg-white/10 px-4 py-2"><div className="text-[10px] text-slate-300">{label}</div><div className="mt-0.5 text-lg font-black font-num">{toFa(value)}</div></div>; }
function Fact({ label, value }: { label: string; value: string }) { return <div><div className="text-[10px] text-slate-500">{label}</div><div className="mt-1 font-bold text-slate-800 font-num">{value}</div></div>; }
function Status({ status }: { status: string }) { const config: Record<string, [string,string]> = { confirmed:["تأیید شده","bg-emerald-700 text-white"], pending:["در انتظار پاسخ","bg-amber-500 text-white"], cancelled:["لغو شده","bg-rose-600 text-white"], completed:["انجام شده","bg-slate-800 text-white"] }; const [label, cls] = config[status] ?? [status,"bg-slate-700 text-white"]; return <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${cls}`}>{label}</span>; }
