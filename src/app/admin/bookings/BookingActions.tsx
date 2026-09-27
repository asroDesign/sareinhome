"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";

export default function BookingActions({ id, status, cancellation }: { id: number; status: string; cancellation?: { id: number; status: string; reason: string } | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const act = async (newStatus: string) => {
    setBusy(true);
    try {
      await fetch(`/api/admin/bookings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: newStatus }) });
      router.refresh();
    } finally { setBusy(false); }
  };

  const reviewCancellation = async (decision: "approved" | "rejected") => {
    const reason = decision === "rejected" ? window.prompt("علت رد درخواست کنسلی را وارد کنید:") : undefined;
    if (decision === "rejected" && !reason?.trim()) return;
    if (decision === "approved" && !window.confirm("رزرو لغو و مبلغ پرداخت‌شده به کیف پول مهمان بازگردانده شود؟")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/booking-cancellations/${cancellation!.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision, reason }),
      });
      const data = await res.json();
      if (!res.ok) window.alert(data.error ?? "بررسی درخواست انجام نشد");
      else router.refresh();
    } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-wrap gap-1">
      {cancellation?.status === "pending" ? (
        <div className="mb-1 w-full rounded-lg border border-amber-200 bg-amber-50 p-2">
          <div className="text-[10px] font-bold text-amber-800">درخواست کنسلی میزبان</div>
          <div className="mt-1 line-clamp-2 text-[10px] text-amber-700">{cancellation.reason}</div>
          <div className="mt-2 flex gap-1">
            <button onClick={() => reviewCancellation("approved")} disabled={busy} className="rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">تأیید کنسلی</button>
            <button onClick={() => reviewCancellation("rejected")} disabled={busy} className="rounded-md bg-white px-2 py-1 text-[10px] font-bold text-rose-700 ring-1 ring-rose-200">رد درخواست</button>
          </div>
        </div>
      ) : null}
      {status === "pending" ? (
        <button onClick={() => act("confirmed")} disabled={busy} className="rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">تایید</button>
      ) : null}
      {status === "confirmed" ? (
        <button onClick={() => act("completed")} disabled={busy} className="rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-bold text-white">اتمام</button>
      ) : null}
      {status !== "cancelled" ? (
        <button onClick={() => act("cancelled")} disabled={busy} className="rounded-md bg-rose-600 px-2 py-1 text-[10px] font-bold text-white">لغو</button>
      ) : null}
      <button className="grid h-6 w-6 place-items-center rounded-md border border-slate-200 text-slate-500">
        <Icon name="More" size={12} color="#64748b" />
      </button>
    </div>
  );
}
