"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { JalaliDatePicker } from "@/components/JalaliDatePicker";
import { formatJalali } from "@/lib/jalali";
import { Spinner } from "@/components/Loading";

export default function AgencySubscription({
  id, active, expiresAt, packages,
}: {
  id: number; active: boolean; expiresAt: Date | null;
  packages: { id: number; name: string; durationDays: number }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [expIso, setExpIso] = useState(
    expiresAt ? new Date(expiresAt).toISOString().slice(0, 10) : nextMonthIso()
  );
  const [packageId, setPackageId] = useState<number>(packages[0]?.id ?? 0);
  const [busy, setBusy] = useState(false);

  const activate = async () => {
    setBusy(true);
    try {
      await fetch(`/api/admin/agencies/${id}/subscription`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionActive: true, subscriptionExpiresAt: expIso, subscriptionPackageId: packageId || null }),
      });
      setOpen(false);
      router.refresh();
    } finally { setBusy(false); }
  };
  const deactivate = async () => {
    if (!confirm("اشتراک این آژانس غیرفعال شود؟")) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/agencies/${id}/subscription`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionActive: false }),
      });
      router.refresh();
    } finally { setBusy(false); }
  };

  const isExpired = expiresAt && new Date(expiresAt) < new Date();

  return (
    <div className="flex flex-col items-start gap-1">
      {active && !isExpired ? (
        <>
          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            ✓ فعال {expiresAt ? `تا ${formatJalali(expiresAt)}` : ""}
          </span>
          <button onClick={deactivate} disabled={busy} className="rounded-md border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-600 disabled:opacity-40">
            غیرفعال کن
          </button>
        </>
      ) : (
        <>
          {isExpired ? <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">منقضی</span> : null}
          <button onClick={() => setOpen(true)} className="rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">فعال‌سازی</button>
        </>
      )}

      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <div className="font-bold text-slate-900">فعال‌سازی اشتراک آژانس</div>
              <button onClick={() => setOpen(false)} className="text-slate-400">✕</button>
            </div>
            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-700">پکیج</span>
                <select value={packageId} onChange={(e) => setPackageId(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <option value="0">— بدون پکیج مشخص —</option>
                  {packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-700">تاریخ انقضا</span>
                <JalaliDatePicker value={expIso} onChange={setExpIso} />
              </label>
              <div className="flex gap-2 pt-2">
                <button onClick={activate} disabled={busy} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white disabled:opacity-40">
                  {busy ? <Spinner size={16} /> : null}
                  ✓ فعال‌سازی
                </button>
                <button onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">لغو</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function nextMonthIso(): string {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  return d.toISOString().slice(0, 10);
}
