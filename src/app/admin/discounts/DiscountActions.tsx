"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";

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
      <button onClick={() => act({ isActive: !isActive })} disabled={busy} className={`btn btn-xs ${isActive ? "btn-success" : "btn-ghost"}`}>
        {isActive ? <><Icon name="TickCircle" size={13} /> فعال</> : "فعال‌سازی"}
      </button>
      <button onClick={del} disabled={busy} className="btn btn-error btn-outline btn-xs">حذف</button>
    </div>
  );
}
