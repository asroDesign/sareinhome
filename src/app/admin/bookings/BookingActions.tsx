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
        <div className="mb-1 w-full rounded-lg border border-warning/30 bg-warning/10 p-2">
          <div className="text-[10px] font-bold text-warning">درخواست کنسلی میزبان</div>
          <div className="mt-1 line-clamp-2 text-[10px] text-warning">{cancellation.reason}</div>
          <div className="mt-2 flex gap-1">
            <button onClick={() => reviewCancellation("approved")} disabled={busy} className="rounded-md bg-success px-2 py-1 text-[10px] font-bold text-white">تأیید کنسلی</button>
            <button onClick={() => reviewCancellation("rejected")} disabled={busy} className="rounded-md bg-base-100 px-2 py-1 text-[10px] font-bold text-error ring-1 ring-error/40">رد درخواست</button>
          </div>
        </div>
      ) : null}
      {status === "pending" ? (
        <button onClick={() => act("confirmed")} disabled={busy} className="rounded-md bg-success px-2 py-1 text-[10px] font-bold text-white">تایید</button>
      ) : null}
      {status === "confirmed" ? (
        <button onClick={() => act("completed")} disabled={busy} className="rounded-md bg-info px-2 py-1 text-[10px] font-bold text-white">اتمام</button>
      ) : null}
      {status !== "cancelled" ? (
        <button onClick={() => act("cancelled")} disabled={busy} className="rounded-md bg-error px-2 py-1 text-[10px] font-bold text-white">لغو</button>
      ) : null}
      <button className="grid h-6 w-6 place-items-center rounded-md border border-base-300 text-base-content/60">
        <Icon name="More" size={12} color="#64748b" />
      </button>
    </div>
  );
}
