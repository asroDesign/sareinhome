"use client";

import { Icon } from "@/components/Icon";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { TextInput } from "@/components/forms";
import { formatJalali } from "@/lib/jalali";
import { toFa } from "@/lib/format";
import { RENEWAL_PRESETS } from "@/lib/property-renewal-constants";

export default function RenewListingModal({
  id, title, currentExpiresAt, status, onClose,
}: {
  id: number;
  title: string;
  currentExpiresAt: string | null;
  status: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"days" | "until">("days");
  const [days, setDays] = useState<number>(90);
  const [until, setUntil] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const submit = async () => {
    if (mode === "days" && (!Number.isSafeInteger(days) || days < 1)) return;
    if (mode === "until" && !until) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      const r = await fetch(`/api/admin/properties/${id}/renew`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(mode === "days" ? { days } : { until: new Date(`${until}T23:59:59+03:30`).toISOString() }),
          reason: reason.trim() || undefined,
        }),
      });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d?.ok) throw new Error(d?.error ?? "تمدید آگهی ناموفق بود.");
      setSuccess(`آگهی تا ${formatJalali(d.property.expiresAt)} تمدید شد${d.restored ? " و دوباره منتشر شد." : "."}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تمدید آگهی ناموفق بود.");
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-neutral/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md rounded-box shadow-md bg-base-100 p-5" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-base-content">تمدید آگهی</h3>
            <p className="mt-1 line-clamp-1 text-xs text-base-content/60">{title}</p>
          </div>
          <button onClick={onClose} className="btn btn-circle btn-xs" aria-label="بستن"><Icon name="CloseLine" size={18} /></button>
        </div>

        <div className="mt-4 rounded-box bg-base-200/70 p-3 text-xs leading-6 text-base-content/70">
          انقضای فعلی: <b className="font-num text-base-content">{currentExpiresAt ? formatJalali(currentExpiresAt) : "بدون انقضا"}</b>
          {status === "archived" || status === "expired" ? <span className="text-warning"> — تمدید، آگهی را دوباره منتشر می‌کند.</span> : null}
          <div className="mt-1">تمدید مستقل از پکیج است و فقط مهلت آگهی را تغییر می‌دهد.</div>
        </div>

        <div className="mt-4 flex gap-1 rounded-full bg-base-200/70 p-1 text-xs font-medium">
          <button onClick={() => setMode("days")} className={`flex-1 rounded-full py-1.5 ${mode === "days" ? "bg-primary text-primary-content" : "text-base-content/70"}`}>به مدت…</button>
          <button onClick={() => setMode("until")} className={`flex-1 rounded-full py-1.5 ${mode === "until" ? "bg-primary text-primary-content" : "text-base-content/70"}`}>تا تاریخ مشخص</button>
        </div>

        {mode === "days" ? (
          <div className="mt-3">
            <div className="flex flex-wrap gap-1.5">
              {RENEWAL_PRESETS.map((d) => (
                <button key={d} onClick={() => setDays(d)} className={`rounded-full px-3 py-1.5 text-xs font-medium ${days === d ? "bg-primary text-primary-content" : "bg-base-200 text-base-content/70"}`}>
                  {toFa(d)} روز
                </button>
              ))}
            </div>
            <label className="mt-3 block">
              <span className="mb-1 block text-xs font-medium text-base-content/70">یا مدت دلخواه (روز)</span>
              <TextInput type="number" min={1} max={3650} value={String(days)} onChange={(e) => setDays(Number(e.target.value))} className="w-full font-num" />
            </label>
            <p className="mt-2 text-xs leading-5 text-base-content/60">برای آگهی فعال، مدت روی انقضای فعلی اضافه می‌شود؛ برای آگهی منقضی‌شده از همین امروز محاسبه می‌شود.</p>
          </div>
        ) : (
          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-medium text-base-content/70">انقضا تا پایان روز (میلادی)</span>
            <TextInput type="date" value={until} onChange={(e) => setUntil(e.target.value)} className="w-full font-num" dir="ltr" />
          </label>
        )}

        <label className="mt-3 block">
          <span className="mb-1 block text-xs font-medium text-base-content/70">دلیل تمدید (اختیاری، ثبت می‌شود)</span>
          <TextInput value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثلاً: درخواست مالک / تمدید رایگان" className="w-full" />
        </label>

        {error ? <p role="alert" className="mt-3 rounded-box bg-error/10 p-3 text-xs text-error">{error}</p> : null}
        {success ? <p className="mt-3 rounded-box bg-success/10 p-3 text-xs font-medium text-success">{success}</p> : null}

        <div className="mt-4 flex gap-2">
          <button onClick={submit} disabled={busy || (mode === "days" && (!Number.isSafeInteger(days) || days < 1)) || (mode === "until" && !until)} className="btn btn-primary btn-sm flex-1">
            {busy ? "در حال تمدید…" : "تمدید آگهی"}
          </button>
          <button onClick={onClose} className="btn btn-ghost btn-sm">انصراف</button>
        </div>
      </div>
    </div>
  );
}
