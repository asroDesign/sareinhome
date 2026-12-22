"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPrice, toFa } from "@/lib/format";
import { propertyHref } from "@/lib/property-url";
import { TextareaInput } from "@/components/forms";

export type MyBooking = {
  id: number; guestName: string; checkIn: string; checkOut: string; nights: number; guestCount: number; carCount: number;
  total: number; amountDueNow: number; remainingAtProperty: number; status: string; paymentStatus: string;
  reservationCode: string | null; propTitle: string | null; propSlug: string | null; propCover: string | null; createdAt: string;
  canCancel: boolean; cancellationReason: string | null; refundAmount: number;
};

export function MyBookingsClient({ rows }: { rows: MyBooking[] }) {
  const upcoming = rows.filter((b) => b.status !== "cancelled").length;
  return <main className="mx-auto max-w-5xl space-y-6" dir="rtl">
    <header className="overflow-hidden rounded-3xl bg-neutral px-6 py-7 text-white sm:px-8">
      <div className="text-xs font-bold text-success">سفرهای شما در یک نگاه</div><h1 className="mt-1 text-2xl font-black">رزروهای من</h1>
      <p className="mt-2 text-sm text-base-content/60">مدیریت رزرو، پیگیری پرداخت و دریافت ووچر اقامت</p>
      <div className="mt-5 flex gap-3"><Stat label="همه رزروها" value={rows.length} /><Stat label="سفرهای فعال" value={upcoming} /></div>
    </header>
    {!rows.length ? <section className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center"><div className="text-lg font-extrabold text-base-content">هنوز رزروی ثبت نکرده‌اید</div><p className="mt-2 text-sm text-base-content/60">اقامتگاه مناسب سفرتان را پیدا کنید.</p><Link href="/daily" className="mt-5 inline-flex rounded-xl bg-success px-5 py-3 text-sm font-bold text-white">جست‌وجوی اقامتگاه‌ها</Link></section> :
      <div className="space-y-4">{rows.map((b) => <BookingCard key={b.id} row={b} />)}</div>}
  </main>;
}

function BookingCard({ row: b }: { row: MyBooking }) {
  const router = useRouter();
  const [printing, setPrinting] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [cancelMessage, setCancelMessage] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const paid = b.paymentStatus === "paid";
  const printVoucher = () => { setPrinting(true); window.setTimeout(() => { window.print(); window.setTimeout(() => setPrinting(false), 400); }, 50); };
  const cancel = async () => {
    setCancelling(true); setCancelError("");
    try {
      const response = await fetch(`/api/bookings/${b.id}/cancel`, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ reason: cancelReason }) });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error ?? "لغو رزرو ناموفق بود.");
      setCancelOpen(false);
      setCancelMessage(data.refundAmount > 0 ? `${formatPrice(data.refundAmount)} به کیف پول شما برگشت داده شد.` : "رزرو بدون پرداخت لغو شد.");
      router.refresh();
    } catch (error) { setCancelError(error instanceof Error ? error.message : "لغو رزرو ناموفق بود."); }
    finally { setCancelling(false); }
  };
  return <article className={`booking-card overflow-hidden rounded-3xl border border-base-300 bg-base-100 shadow-sm ${printing ? "printing" : ""}`}>
    <div className="grid md:grid-cols-[220px_1fr]">
      <div className="relative h-48 bg-base-200 md:h-full md:min-h-56">
        {b.propCover ? <>
          <span className="sr-only">تصویر {b.propTitle ?? "اقامتگاه"}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.propCover} alt={b.propTitle ?? "اقامتگاه"} className="h-full w-full object-cover" />
        </> : <div className="grid h-full place-items-center text-sm text-base-content/50">تصویر اقامتگاه</div>}
        <div className="absolute right-3 top-3"><Status status={b.status} /></div>
      </div>
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-[11px] text-base-content/60">رزرو شماره {toFa(b.id)}</div>{b.propSlug ? <Link href={propertyHref(b.propSlug)} className="mt-1 block text-lg font-black text-base-content hover:text-success">{b.propTitle}</Link> : <h2 className="mt-1 text-lg font-black">اقامتگاه</h2>}</div><div className="text-left"><div className="text-lg font-black text-base-content font-num">{formatPrice(b.total)}</div><div className={`mt-1 text-[11px] font-bold ${paid ? "text-success" : b.paymentStatus === "refunded" ? "text-info" : "text-warning"}`}>{paid ? "پرداخت آنلاین انجام شده" : b.paymentStatus === "refunded" ? "مبلغ پرداختی برگشت داده شد" : "پرداخت تکمیل نشده"}</div></div></div>
        <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-base-200/60 p-4 text-xs sm:grid-cols-4"><Fact label="ورود" value={b.checkIn} /><Fact label="خروج" value={b.checkOut} /><Fact label="مدت اقامت" value={`${toFa(b.nights)} شب`} /><Fact label="مهمان‌ها" value={`${toFa(b.guestCount)} نفر`} /></div>
        {b.status === "cancelled" && b.refundAmount > 0 ? <div className="mt-4 rounded-xl border border-success/30 bg-success/10 p-3 text-xs text-success">مبلغ {formatPrice(b.refundAmount)} به کیف پول برگشت داده شد. <Link className="font-bold underline" href="/dashboard/wallet">مشاهده کیف پول</Link></div> : null}
        {b.cancellationReason && b.status === "cancelled" ? <div className="mt-2 text-[11px] text-base-content/60">علت لغو: {b.cancellationReason}</div> : null}
        {cancelMessage ? <div role="status" className="mt-3 rounded-xl bg-success/10 p-3 text-xs text-success">{cancelMessage}</div> : null}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-base-content/60">{b.remainingAtProperty && b.status !== "cancelled" ? `پرداخت در محل: ${formatPrice(b.remainingAtProperty)}` : `ثبت درخواست: ${b.createdAt}`}</div>
          <div className="flex flex-wrap gap-2">{paid && b.reservationCode && b.status !== "cancelled" ? <button onClick={printVoucher} className="rounded-xl bg-success px-4 py-2.5 text-xs font-extrabold text-white hover:bg-success">چاپ ووچر</button> : null}
            {b.canCancel ? <button onClick={() => setCancelOpen(true)} className="rounded-xl border border-error/30 bg-base-100 px-4 py-2.5 text-xs font-extrabold text-error hover:bg-error/10">لغو رزرو</button> : null}</div>
        </div>
        {cancelOpen ? <div className="mt-4 rounded-2xl border border-error/30 bg-error/10 p-4">
          <h3 className="font-bold text-error">تأیید لغو رزرو</h3>
          <p className="mt-1 text-xs leading-6 text-base-content/70">لغو فقط تا پیش از روز ورود ممکن است. {paid ? `مبلغ آنلاین ${formatPrice(b.amountDueNow)} به کیف پول شما برمی‌گردد؛ مبلغ قابل پرداخت در محل شامل بازپرداخت نیست.` : "چون پرداختی انجام نشده، مبلغی برای بازگشت وجود ندارد."}</p>
          <label className="mt-3 block text-xs font-semibold text-base-content/70">دلیل لغو (اختیاری)<TextareaInput value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} maxLength={300} rows={2} className="mt-1 w-full" /></label>
          {cancelError ? <p role="alert" className="mt-2 text-xs text-error">{cancelError}</p> : null}
          <div className="mt-3 flex gap-2"><button disabled={cancelling} onClick={cancel} className="rounded-lg bg-error px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{cancelling ? "در حال لغو…" : "لغو رزرو و بازگشت وجه"}</button><button disabled={cancelling} onClick={() => setCancelOpen(false)} className="rounded-lg border border-base-300 bg-base-100 px-4 py-2 text-xs font-bold text-base-content/70">انصراف</button></div>
        </div> : null}
        {paid && b.reservationCode && b.status !== "cancelled" ? <div className="voucher-print mt-5 rounded-2xl border-2 border-dashed border-success/30 bg-success/10 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-success/30 pb-4"><div><div className="text-[11px] font-bold text-success">ووچر رزرو اقامتگاه</div><h2 className="mt-1 text-lg font-black text-base-content">{b.propTitle ?? "اقامتگاه"}</h2></div><div className="text-center"><div className="text-[10px] text-base-content/60">کد پذیرش</div><div className="mt-1 rounded-lg bg-base-100 px-3 py-2 font-mono text-xl font-black tracking-[.2em] text-base-content">{b.reservationCode}</div></div></div>
          <div className="grid grid-cols-2 gap-3 pt-4 text-xs sm:grid-cols-4"><Fact label="نام مهمان" value={b.guestName} /><Fact label="ورود" value={b.checkIn} /><Fact label="خروج" value={b.checkOut} /><Fact label="تعداد مهمان" value={`${toFa(b.guestCount)} نفر`} /></div>
          <p className="mt-4 text-[10px] leading-6 text-base-content/60">این ووچر را هنگام ورود به میزبان ارائه دهید. کد پذیرش فقط برای همین رزرو معتبر است.</p>
        </div> : null}
      </div>
    </div>
    <style jsx global>{`@media print { body * { visibility:hidden!important } .booking-card.printing .voucher-print,.booking-card.printing .voucher-print * {visibility:visible!important} .booking-card.printing .voucher-print {position:absolute;inset:10mm;width:calc(100% - 20mm);background:white!important;border:1px solid #aaa!important;padding:12mm!important} @page {size:A4;margin:0} }`}</style>
  </article>;
}
function Stat({ label, value }: { label: string; value: number }) { return <div className="rounded-xl bg-white/10 px-4 py-2"><div className="text-[10px] text-base-content/60">{label}</div><div className="mt-0.5 text-lg font-black font-num">{toFa(value)}</div></div>; }
function Fact({ label, value }: { label: string; value: string }) { return <div><div className="text-[10px] text-base-content/60">{label}</div><div className="mt-1 font-bold text-base-content font-num">{value}</div></div>; }
function Status({ status }: { status: string }) { const config: Record<string, [string,string]> = { confirmed:["تأیید شده","bg-success text-white"], pending:["در انتظار پاسخ","bg-warning text-white"], cancelled:["لغو شده","bg-error text-white"], completed:["انجام شده","bg-neutral text-white"] }; const [label, cls] = config[status] ?? [status,"bg-neutral text-white"]; return <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${cls}`}>{label}</span>; }
