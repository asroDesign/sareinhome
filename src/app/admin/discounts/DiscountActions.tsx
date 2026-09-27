"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DiscountActions({ id, isActive }: { id: number; isActive: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const act = async (patch: Record<string, unknown>) => {
    setBusy(true);
    try {
      await fetch(`/api/admin/discounts/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      router.refresh();
    } finally { setBusy(false); }
  };
  const del = async () => {
    if (!confirm("این کد حذف شود؟")) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/discounts/${id}`, { method: "DELETE" });
      router.refresh();
    } finally { setBusy(false); }
  };
  return (
    <div className="flex gap-1">
      <button onClick={() => act({ isActive: !isActive })} disabled={busy} className={`rounded-md px-2 py-1 text-[10px] font-bold ${isActive ? "bg-emerald-500 text-white" : "border border-slate-200 text-slate-600"}`}>
        {isActive ? "✓ فعال" : "فعال‌سازی"}
      </button>
      <button onClick={del} disabled={busy} className="rounded-md border border-rose-200 px-2 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-40">حذف</button>
    </div>
  );
}
