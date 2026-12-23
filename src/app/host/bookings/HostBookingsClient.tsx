"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { formatMoney, formatPrice, toFa } from "@/lib/format";
import { TextInput, TextareaInput } from "@/components/forms";

export type HostBookingRow = {
  id: number; guestName: string; guestPhone: string; checkIn: string; checkOut: string;
  guestCount: number; carCount: number; nights: number; pricePerNight: number; total: number;
  commissionRate: number; commission: number; hostShare: number; status: string;
  paymentStatus: string; paymentMethod: string | null; amountDueNow: number; remainingAtProperty: number;
  reservationCode: string | null; checkedInAt: string | null; fundsReleasedAt: string | null;
  createdAt: string; propTitle: string | null; propSlug: string | null; propCover: string | null;
  cancellation: { id: number; status: string; reason: string; rejectionReason: string | null; createdAt: string } | null;
};

export function HostBookingsClient({ rows }: { rows: HostBookingRow[] }) {
  const [active, setActive] = useState<HostBookingRow | null>(null);
  return (
    <>
      <div className="space-y-3">
        {rows.map((row) => <BookingCard key={row.id} row={row} onOpen={() => setActive(row)} />)}
      </div>
      {active ? <BookingModal row={active} onClose={() => setActive(null)} /> : null}
    </>
  );
}

function BookingCard({ row, onOpen }: { row: HostBookingRow; onOpen: () => void }) {
  return (
    <article className="rounded-box shadow-md bg-base-100 p-4 transition hover:shadow-lg">
      <div className="flex flex-wrap items-start gap-3">
        <div className="h-20 w-24 shrink-0 overflow-hidden rounded-box bg-base-200">
          {row.propCover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.propCover} alt="" className="h-full w-full object-cover" />
          ) : <span className="grid h-full place-items-center text-base-content/60"><Icon name="House2" size={28} /></span>}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-2xs text-base-content/60">کد رزرو #{toFa(row.id)}</div>
          <div className="line-clamp-1 text-sm font-medium text-base-content">{row.propTitle ?? "—"}</div>
          <div className="mt-1 text-xs text-base-content/60">مهمان: <b className="text-base-content">{row.guestName}</b></div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-base-content/70">
            <Chip icon="Calendar1">{row.checkIn} تا {row.checkOut}</Chip>
            <Chip icon="Moon">{toFa(row.nights)} شب</Chip>
            <Chip icon="People">{toFa(row.guestCount)} مهمان</Chip>
          </div>
          {row.cancellation ? <CancellationStatus request={row.cancellation} compact /> : null}
        </div>
        <div className="flex min-w-[145px] flex-col items-end gap-2">
          <div className="text-lg font-semibold text-base-content font-num">{formatMoney(row.hostShare)}</div>
          <Status status={row.status} />
          <button onClick={onOpen} className="btn btn-primary btn-sm"><Icon name="Eye" size={14} color="white" />مشاهده جزئیات</button>
        </div>
      </div>
    </article>
  );
}

function BookingModal({ row, onClose }: { row: HostBookingRow; onClose: () => void }) {
  const router = useRouter();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [admissionCode, setAdmissionCode] = useState("");
  const canRequestCancellation = !row.cancellation && !row.checkedInAt && !row.fundsReleasedAt && !["cancelled", "completed"].includes(row.status);

  const requestCancellation = async () => {
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/host/booking-cancellations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: row.id, reason }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "ثبت درخواست انجام نشد"); return; }
      setCancelOpen(false); router.refresh(); onClose();
    } finally { setBusy(false); }
  };

  const decideBooking = async (action: "approve" | "reject") => {
    setBusy(true); setError(null);
    try {
      const response = await fetch(`/api/host/bookings/${row.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) { setError(data.error ?? "به‌روزرسانی درخواست ناموفق بود."); return; }
      router.refresh(); onClose();
    } finally { setBusy(false); }
  };

  const admitGuest = async () => {
    setBusy(true); setError(null);
    try {
      const response = await fetch(`/api/host/bookings/${row.id}/admit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reservationCode: admissionCode }) });
      const data = await response.json();
      if (!response.ok || !data.ok) { setError(data.error ?? "ثبت پذیرش انجام نشد."); return; }
      setAdmissionCode(""); router.refresh();
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[10000] overflow-y-auto bg-neutral/65 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="mx-auto my-5 w-full max-w-3xl overflow-hidden rounded-box bg-base-100 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-base-300 px-5 py-4">
          <div><div className="text-xs text-base-content/60">جزئیات رزرو</div><h2 className="font-semibold text-base-content">رزرو #{toFa(row.id)} — {row.propTitle}</h2></div>
          <button onClick={onClose} aria-label="بستن" className="grid h-9 w-9 place-items-center rounded-full bg-base-200 text-base-content/60"><Icon name="CloseSquare" size={18} /></button>
        </div>

        <div className="booking-voucher space-y-5 p-5 sm:p-7" dir="rtl">
          {row.status === "pending" ? <div className="rounded-box border border-warning/30 bg-warning/10 p-4">
            <p className="text-xs leading-6 text-warning">این درخواست تا ۱۵ دقیقه برای شما نگه داشته شده است. با تأیید درخواست، مهمان می‌تواند پرداخت آنلاین را انجام دهد.</p>
            {error && <p className="mt-2 text-xs text-error">{error}</p>}
            <div className="mt-3 flex gap-2">
              <button disabled={busy} onClick={() => decideBooking("approve")} className="btn btn-success btn-sm">تأیید و اجازه پرداخت</button>
              <button disabled={busy} onClick={() => decideBooking("reject")} className="btn btn-error btn-outline btn-sm">رد درخواست</button>
            </div>
          </div> : null}
          <div className="hidden voucher-print-header border-b-2 border-base-300 pb-4 print:flex print:items-center print:justify-between">
            <div><div className="text-2xl font-semibold">ووچر رزرو اقامتگاه</div><div className="text-sm text-base-content/60">ارائه این برگه هنگام پذیرش الزامی است</div></div>
            <div className="text-left"><div className="text-xs text-base-content/60">کد رزرو</div><div className="text-xl font-semibold font-num">{row.reservationCode ?? `#${row.id}`}</div></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Section title="اطلاعات مهمان" icon="User"><Detail label="نام و نام خانوادگی" value={row.guestName} /><Detail label="شماره تماس" value={row.guestPhone} /></Section>
            <Section title="زمان اقامت" icon="Calendar1"><Detail label="تاریخ ورود" value={row.checkIn} /><Detail label="تاریخ خروج" value={row.checkOut} /><Detail label="مدت اقامت" value={`${toFa(row.nights)} شب`} /></Section>
            <Section title="ظرفیت رزرو" icon="People"><Detail label="تعداد مهمان" value={`${toFa(row.guestCount)} نفر`} /><Detail label="تعداد خودرو" value={`${toFa(row.carCount)} دستگاه`} /></Section>
            <Section title="اطلاعات پرداخت" icon="Wallet2"><Detail label="مبلغ کل" value={formatMoney(row.total)} /><Detail label="پرداخت‌شده" value={formatMoney(row.amountDueNow)} /><Detail label="پرداخت در محل" value={formatPrice(row.remainingAtProperty)} /><Detail label="وضعیت پرداخت" value={paymentLabel(row.paymentStatus)} /></Section>
          </div>
          <div className="rounded-box border border-primary/30 bg-primary/10 p-4"><div className="text-xs text-primary">سهم میزبان پس از کسر کمیسیون {toFa(row.commissionRate)}٪</div><div className="mt-1 text-xl font-semibold text-base-content font-num">{formatMoney(row.hostShare)}</div></div>
          {row.reservationCode ? <div className="rounded-box border border-base-300 bg-base-200/60 p-4"><div className="text-xs font-medium text-base-content">کد رزرو مهمان</div><div className="mt-1 text-2xl font-semibold tracking-widest font-num">{row.reservationCode}</div><p className="mt-1 text-xs text-base-content/60">برای ثبت پذیرش، مهمان باید کد ووچر را به شما بدهد.</p></div> : null}
          {row.status === "confirmed" && row.paymentStatus === "paid" && row.reservationCode && !row.checkedInAt ? <div className="rounded-box border border-warning/30 bg-warning/10 p-4 print:hidden"><div className="text-sm font-semibold text-warning">ثبت پذیرش مهمان</div><p className="mt-1 text-xs leading-6 text-warning">پس از تطبیق کد رزرو در روز ورود، پذیرش را ثبت کنید تا سهم آنلاین رزرو به کیف پول شما منتقل شود.</p><div className="mt-3 flex flex-col gap-2 sm:flex-row"><TextInput dir="ltr" value={admissionCode} onChange={(e) => setAdmissionCode(e.target.value.toUpperCase().slice(0, 20))} placeholder="کد رزرو مهمان" className="flex-1 text-center font-mono tracking-widest" /><button disabled={busy || admissionCode.length !== 20} onClick={admitGuest} className="btn btn-warning btn-sm">تأیید کد و ثبت پذیرش</button></div>{error ? <p className="mt-2 text-xs text-error">{error}</p> : null}</div> : null}
          {row.checkedInAt ? <div className="rounded-box bg-primary/10 p-3 text-xs font-medium text-primary">پذیرش مهمان ثبت شده است؛ تسویه سهم آنلاین انجام شد.</div> : null}
          <div className="flex items-center justify-between rounded-box bg-base-200/60 p-3 text-xs"><span>وضعیت رزرو</span><Status status={row.status} /></div>
          {row.cancellation ? <CancellationStatus request={row.cancellation} /> : null}
          <div className="hidden border-t border-base-300 pt-5 text-center text-xs text-base-content/60 print:block">این ووچر به‌صورت سیستمی صادر شده است — تاریخ صدور رزرو: {row.createdAt}</div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-base-300 bg-base-200/60 px-5 py-4 print:hidden">
          {row.paymentStatus === "paid" && row.reservationCode ? <button onClick={() => window.print()} className="btn btn-primary btn-sm"><Icon name="Printer" size={16} color="white" />پرینت ووچر</button> : null}
          {canRequestCancellation ? <button onClick={() => setCancelOpen(true)} className="btn btn-error btn-outline btn-sm"><Icon name="CloseCircle" size={16} />درخواست کنسلی</button> : null}
        </div>

        {cancelOpen ? <div className="border-t border-error/30 bg-error/10 p-5 print:hidden"><label className="text-xs font-medium text-base-content">دلیل درخواست کنسلی</label><TextareaInput value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="دلیل کنسلی و توضیحات لازم برای ادمین را بنویسید..." className="mt-2 w-full outline-none" />{error ? <p className="mt-2 text-xs text-error">{error}</p> : null}<div className="mt-3 flex gap-2"><button onClick={requestCancellation} disabled={busy || reason.trim().length < 5} className="rounded-box bg-error px-4 py-2 text-xs font-medium text-white disabled:opacity-40">{busy ? "در حال ثبت..." : "ثبت درخواست"}</button><button onClick={() => setCancelOpen(false)} className="rounded-box shadow-md bg-base-100 px-4 py-2 text-xs font-medium text-base-content/70">انصراف</button></div></div> : null}
      </div>
      <style jsx global>{`@media print { body * { visibility: hidden !important; } .booking-voucher, .booking-voucher * { visibility: visible !important; } .booking-voucher { position: absolute; inset: 0; width: 100%; background: white; padding: 24px !important; } @page { size: A4; margin: 14mm; } }`}</style>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: Parameters<typeof Icon>[0]["name"]; children: React.ReactNode }) { return <section className="rounded-box border border-base-300 p-4"><h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-base-content"><Icon name={icon} size={17} className="text-primary" />{title}</h3><div className="space-y-2">{children}</div></section>; }
function Detail({ label, value }: { label: string; value: string }) { return <div className="flex items-center justify-between gap-3 text-xs"><span className="text-base-content/60">{label}</span><b className="text-left text-base-content font-num">{value}</b></div>; }
function Chip({ icon, children }: { icon: Parameters<typeof Icon>[0]["name"]; children: React.ReactNode }) { return <span className="flex items-center gap-1 rounded-field bg-base-200 px-2 py-1"><Icon name={icon} size={13} />{children}</span>; }
function Status({ status }: { status: string }) { const map: Record<string, [string, string]> = { confirmed: ["تأیید شده", "bg-success/10 text-success"], pending: ["در انتظار تأیید", "bg-warning/10 text-warning"], cancelled: ["لغو شده", "bg-error/10 text-error"], completed: ["انجام شده", "bg-info/10 text-info"] }; const s = map[status] ?? [status, "bg-base-200 text-base-content/70"]; return <span className={`rounded-full px-2.5 py-1 text-2xs font-medium ${s[1]}`}>{s[0]}</span>; }
function CancellationStatus({ request, compact = false }: { request: NonNullable<HostBookingRow["cancellation"]>; compact?: boolean }) { const cfg: Record<string, [string, string]> = { pending: ["درخواست کنسلی در انتظار بررسی ادمین است", "border-warning/30 bg-warning/10 text-warning"], approved: ["درخواست کنسلی تأیید شد", "border-success/30 bg-success/10 text-success"], rejected: ["ادمین با درخواست کنسلی موافقت نکرد", "border-error/30 bg-error/10 text-error"] }; const c = cfg[request.status] ?? [request.status, "border-base-300 bg-base-200/60 text-base-content"]; return <div className={`${compact ? "mt-2 px-2 py-1.5 text-2xs" : "p-4 text-xs"} rounded-box border ${c[1]}`}><div className="flex items-center gap-1.5 font-medium"><Icon name={request.status === "pending" ? "Clock" : request.status === "approved" ? "TickCircle" : "Warning2"} size={14} />{c[0]}</div>{!compact ? <><div className="mt-2 text-base-content/70">دلیل شما: {request.reason}</div>{request.rejectionReason ? <div className="mt-1 font-medium">دلیل ادمین: {request.rejectionReason}</div> : null}</> : null}</div>; }
function paymentLabel(status: string) { return ({ paid: "پرداخت شده", unpaid: "پرداخت نشده", refunded: "بازپرداخت شده" } as Record<string, string>)[status] ?? status; }
