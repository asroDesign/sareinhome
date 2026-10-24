"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { formatJalali } from "@/lib/jalali";
import { formatPrice } from "@/lib/format";
import { Spinner } from "@/components/Loading";

type PackageOption = { id: number; name: string; durationDays: number; price: number; taxPercent: number; discountPercent: number };
type Notice = { message: string; invoiceUrl?: string; failedSms?: boolean };

export default function AgencySubscription({
  id, active, expiresAt, packages,
}: {
  id: number; active: boolean; expiresAt: Date | null; packages: PackageOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [packageId, setPackageId] = useState<number>(packages[0]?.id ?? 0);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "online">("online");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const selectedPackage = useMemo(() => packages.find((pkg) => pkg.id === packageId), [packages, packageId]);
  const amount = selectedPackage
    ? Math.max(0, selectedPackage.price - Math.round(selectedPackage.price * selectedPackage.discountPercent / 100))
    : 0;
  const total = selectedPackage ? amount + Math.round(amount * selectedPackage.taxPercent / 100) : 0;

  const addPackage = async () => {
    setBusy(true);
    setError("");
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/agencies/${id}/subscription`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId, paymentMethod }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        setError(result.error ?? "صورتحساب صادر نشد.");
        return;
      }
      if (result.paymentUrl) {
        window.location.href = result.paymentUrl;
        return;
      }
      setOpen(false);
      setNotice({ message: result.message, invoiceUrl: result.invoiceUrl, failedSms: !result.smsSent });
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const deactivate = async () => {
    if (!confirm("اشتراک این آژانس غیرفعال شود؟")) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/agencies/${id}/subscription`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionActive: false }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) alert(result.error ?? "غیرفعال‌سازی انجام نشد.");
      router.refresh();
    } finally { setBusy(false); }
  };

  const isExpired = expiresAt && new Date(expiresAt) < new Date();
  const isActive = active && !isExpired;

  return (
    <div className="flex min-w-40 flex-col items-start gap-1.5">
      {isActive ? <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">فعال{expiresAt ? ` تا ${formatJalali(expiresAt)}` : ""}</span> : <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${isExpired ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>{isExpired ? "منقضی" : "غیرفعال"}</span>}
      <button onClick={() => { setError(""); setOpen(true); }} disabled={packages.length === 0} className="rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-bold text-white disabled:opacity-40">افزودن / تمدید پکیج</button>
      {isActive ? <button onClick={deactivate} disabled={busy} className="rounded-md border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-600 disabled:opacity-40">غیرفعال کن</button> : null}
      {notice ? <div className={`max-w-56 rounded-lg p-2 text-[10px] leading-5 ${notice.failedSms ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>
        {notice.message}{notice.invoiceUrl ? <a href={notice.invoiceUrl} target="_blank" rel="noreferrer" className="mr-1 font-bold underline">مشاهده صورتحساب</a> : null}
      </div> : null}

      {open ? <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setOpen(false)}>
        <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
          <div className="mb-4 flex items-center justify-between"><h2 className="font-bold text-slate-900">صدور صورتحساب پکیج آژانس</h2><button onClick={() => setOpen(false)} className="text-slate-400" aria-label="بستن">×</button></div>
          <div className="space-y-4">
            <label className="block text-xs font-bold text-slate-700">پکیج
              <select value={packageId} onChange={(event) => setPackageId(Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal">
                {packages.map((pkg) => <option key={pkg.id} value={pkg.id}>{pkg.name} · {formatPrice(pkg.price)} · {pkg.durationDays} روز</option>)}
              </select>
            </label>
            {selectedPackage ? <div className="rounded-xl bg-slate-50 p-3 text-xs"><div className="flex justify-between"><span>قیمت پکیج</span><b>{formatPrice(selectedPackage.price)}</b></div>{selectedPackage.discountPercent > 0 ? <div className="mt-2 flex justify-between"><span>تخفیف ({selectedPackage.discountPercent}٪)</span><b className="text-emerald-700">− {formatPrice(selectedPackage.price - amount)}</b></div> : null}<div className="mt-2 flex justify-between"><span>مالیات ({selectedPackage.taxPercent}٪)</span><b>{formatPrice(Math.round(amount * selectedPackage.taxPercent / 100))}</b></div><div className="mt-2 flex justify-between border-t border-slate-200 pt-2 font-bold"><span>مبلغ صورتحساب</span><b className="text-emerald-700">{formatPrice(total)}</b></div></div> : null}
            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="mb-2 text-xs font-bold text-slate-700">روش دریافت مبلغ</legend>
              {(["online", "cash"] as const).map((method) => <label key={method} className={`cursor-pointer rounded-xl border p-3 text-xs ${paymentMethod === method ? "border-indigo-500 bg-indigo-50 text-indigo-900" : "border-slate-200 text-slate-700"}`}>
                <input type="radio" name={`payment-${id}`} checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} className="ml-2 accent-indigo-600" />
                {method === "online" ? "آنلاین با زرین‌پال" : "نقدی؛ صدور فاکتور و پیامک به مدیر آژانس"}
              </label>)}
            </fieldset>
            {paymentMethod === "cash" ? <p className="rounded-xl bg-amber-50 p-3 text-[11px] leading-5 text-amber-900">پس از ارسال پیامک، صورتحساب تا زمان ثبت دریافت وجه در بخش سفارش‌ها در انتظار می‌ماند و اشتراک فعال نمی‌شود.</p> : null}
            {error ? <div role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</div> : null}
            <div className="flex gap-2"><button onClick={addPackage} disabled={busy || !packageId} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? <Spinner size={16} /> : null}{busy ? "در حال ثبت…" : paymentMethod === "online" ? "ادامه به درگاه پرداخت" : "صدور صورتحساب نقدی"}</button><button onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">لغو</button></div>
          </div>
        </div>
      </div> : null}
    </div>
  );
}
