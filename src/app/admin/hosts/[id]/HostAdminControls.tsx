"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CurrencyInput } from "@/components/CurrencyInput";

export default function HostAdminControls({ hostId, identityStatus, commissionRate, payoutLimit, blocked, reason, adminNote }: { hostId: number; identityStatus: string; commissionRate: number | null; payoutLimit: number | null; blocked: boolean; reason: string; adminNote: string }) {
  const router = useRouter(); const [rate, setRate] = useState(commissionRate == null ? "" : String(commissionRate)); const [limit, setLimit] = useState(payoutLimit == null ? "" : String(payoutLimit));
  const [isBlocked, setBlocked] = useState(blocked); const [blockReason, setReason] = useState(reason); const [note, setNote] = useState(adminNote); const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  const save = async () => {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/hosts/${hostId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ commissionRate: rate === "" ? null : Number(rate), payoutLimit: limit === "" ? null : Number(limit), activityBlocked: isBlocked, blockReason, adminNote: note }) });
      const data = await response.json(); if (!response.ok || !data.ok) throw new Error(data.error || "ثبت تغییرات ناموفق بود.");
      setMessage("شرایط میزبان ذخیره شد."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "خطا در ذخیره اطلاعات."); }
    finally { setBusy(false); }
  };
  const setIdentity = async (status: "verified" | "needs_info") => {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/hosts/${hostId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ identityStatus: status }) });
      const data = await response.json(); if (!response.ok || !data.ok) throw new Error(data.error || "تغییر وضعیت انجام نشد.");
      setMessage(status === "verified" ? "احراز هویت تأیید شد." : "پرونده برای تکمیل اطلاعات بازگشت."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "خطا در ثبت وضعیت."); }
    finally { setBusy(false); }
  };
  return <div className="space-y-3 text-sm">
    <label className="block"><span className="mb-1 block text-xs text-slate-600">کمیسیون این میزبان (درصد) · خالی = نرخ ملک</span><input type="number" min="0" max="50" step="1" value={rate} onChange={(e) => setRate(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
    <label className="block"><span className="mb-1 block text-xs text-slate-600">حداکثر مبلغ هر درخواست تسویه (تومان) · خالی = بدون سقف</span><CurrencyInput value={limit ? Number(limit) : 0} onValueChange={(value) => setLimit(value ? String(value) : "")} className="w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
    <label className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-xs font-bold"><input type="checkbox" checked={isBlocked} onChange={(e) => setBlocked(e.target.checked)} />توقف فعالیت پنل میزبان</label>
    {isBlocked && <label className="block"><span className="mb-1 block text-xs text-slate-600">دلیل توقف</span><textarea rows={2} value={blockReason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-lg border border-slate-200 p-2" /></label>}
    <label className="block"><span className="mb-1 block text-xs text-slate-600">یادداشت مدیر (نمایش برای میزبان)</span><textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-lg border border-slate-200 p-2" /></label>
    <button disabled={busy} onClick={save} className="w-full rounded-lg bg-slate-900 px-4 py-2.5 font-bold text-white disabled:opacity-50">{busy ? "در حال ذخیره…" : "ذخیره شرایط"}</button>{message && <p className="text-xs text-slate-600">{message}</p>}
    <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3"><button disabled={busy || identityStatus === "verified"} onClick={() => setIdentity("verified")} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">تأیید احراز هویت</button><button disabled={busy} onClick={() => setIdentity("needs_info")} className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-bold text-amber-800">نیازمند تکمیل</button></div>
  </div>;
}
