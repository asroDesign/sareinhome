"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { formatJalali } from "@/lib/jalali";
import { formatMoney, formatPrice } from "@/lib/format";
import { Spinner } from "@/components/Loading";
import { SelectInput } from "@/components/forms";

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
      {isActive ? <span className="rounded-field bg-success/10 px-2 py-0.5 text-2xs font-medium text-success">فعال{expiresAt ? ` تا ${formatJalali(expiresAt)}` : ""}</span> : <span className={`rounded-field px-2 py-0.5 text-2xs font-medium ${isExpired ? "bg-warning/10 text-warning" : "bg-base-200 text-base-content/70"}`}>{isExpired ? "منقضی" : "غیرفعال"}</span>}
      <button onClick={() => { setError(""); setOpen(true); }} disabled={packages.length === 0} className="btn btn-info btn-sm">افزودن / تمدید پکیج</button>
      {isActive ? <button onClick={deactivate} disabled={busy} className="btn btn-error btn-outline btn-sm">غیرفعال کن</button> : null}
      {notice ? <div className={`max-w-56 rounded-field p-2 text-2xs leading-5 ${notice.failedSms ? "bg-warning/10 text-warning" : "bg-success/10 text-success"}`}>
        {notice.message}{notice.invoiceUrl ? <a href={notice.invoiceUrl} target="_blank" rel="noreferrer" className="mr-1 font-medium underline">مشاهده صورتحساب</a> : null}
      </div> : null}

      {open ? <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setOpen(false)}>
        <div className="w-full max-w-lg rounded-box bg-base-100 p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
          <div className="mb-4 flex items-center justify-between"><h2 className="font-medium text-base-content">صدور صورتحساب پکیج آژانس</h2><button onClick={() => setOpen(false)} className="text-base-content/65" aria-label="بستن">×</button></div>
          <div className="space-y-4">
            <label className="block text-xs font-medium text-base-content">پکیج
              <SelectInput value={packageId} onChange={(event) => setPackageId(Number(event.target.value))} className="mt-2 w-full font-normal">
                {packages.map((pkg) => <option key={pkg.id} value={pkg.id}>{pkg.name} · {formatPrice(pkg.price)} · {pkg.durationDays} روز</option>)}
              </SelectInput>
            </label>
            {selectedPackage ? <div className="rounded-box bg-base-200/60 p-3 text-xs"><div className="flex justify-between"><span>قیمت پکیج</span><b>{formatPrice(selectedPackage.price)}</b></div>{selectedPackage.discountPercent > 0 ? <div className="mt-2 flex justify-between"><span>تخفیف ({selectedPackage.discountPercent}٪)</span><b className="text-base-content">− {formatMoney(selectedPackage.price - amount)}</b></div> : null}<div className="mt-2 flex justify-between"><span>مالیات ({selectedPackage.taxPercent}٪)</span><b>{formatMoney(Math.round(amount * selectedPackage.taxPercent / 100))}</b></div><div className="mt-2 flex justify-between border-t border-base-300 pt-2 font-medium"><span>مبلغ صورتحساب</span><b className="text-base-content">{formatMoney(total)}</b></div></div> : null}
            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="mb-2 text-xs font-medium text-base-content">روش دریافت مبلغ</legend>
              {(["online", "cash"] as const).map((method) => <label key={method} className={`cursor-pointer rounded-box border p-3 text-xs ${paymentMethod === method ? "border-info/50 bg-info/10 text-info" : "border-base-300 text-base-content"}`}>
                <input type="radio" name={`payment-${id}`} checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} className="radio radio-primary" />
                {method === "online" ? "آنلاین با زرین‌پال" : "نقدی؛ صدور فاکتور و پیامک به مدیر آژانس"}
              </label>)}
            </fieldset>
            {paymentMethod === "cash" ? <p className="rounded-box bg-warning/10 p-3 text-xs leading-5 text-warning">پس از ارسال پیامک، صورتحساب تا زمان ثبت دریافت وجه در بخش سفارش‌ها در انتظار می‌ماند و اشتراک فعال نمی‌شود.</p> : null}
            {error ? <div role="alert" className="rounded-box bg-error/10 p-3 text-xs text-error">{error}</div> : null}
            <div className="flex gap-2"><button onClick={addPackage} disabled={busy || !packageId} className="btn btn-primary flex-1">{busy ? <Spinner size={16} /> : null}{busy ? "در حال ثبت…" : paymentMethod === "online" ? "ادامه به درگاه پرداخت" : "صدور صورتحساب نقدی"}</button><button onClick={() => setOpen(false)} className="btn btn-secondary btn-outline">لغو</button></div>
          </div>
        </div>
      </div> : null}
    </div>
  );
}
