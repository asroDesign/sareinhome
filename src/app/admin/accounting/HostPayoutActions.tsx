"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function HostPayoutActions({ id }: { id: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const decide = async (decision: "paid" | "rejected") => {
    const trackingCode = decision === "paid" ? window.prompt("کد پیگیری واریز انجام‌شده را وارد کنید:") : "";
    if (decision === "paid" && !trackingCode?.trim()) return;
    const note = decision === "rejected" ? window.prompt("دلیل رد درخواست را وارد کنید:") : "";
    if (decision === "rejected" && !note?.trim()) return;
    if (decision === "paid" && !window.confirm("آیا واریز واقعی به شبای ثبت‌شده انجام شده و می‌خواهید آن را در دفتر مالی ثبت کنید؟")) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/host-payouts/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note, trackingCode }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) window.alert(data.error ?? "ثبت تصمیم مالی انجام نشد.");
      else router.refresh();
    } catch { window.alert("ارتباط با سرور برقرار نشد."); }
    finally { setBusy(false); }
  };
  return <div className="flex gap-1">
    <button onClick={() => decide("paid")} disabled={busy} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[10px] font-bold text-white disabled:opacity-50">ثبت واریز</button>
    <button onClick={() => decide("rejected")} disabled={busy} className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-[10px] font-bold text-rose-700 disabled:opacity-50">رد درخواست</button>
  </div>;
}
