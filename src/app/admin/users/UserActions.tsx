"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";

export default function UserActions({ id, role, isVerified }: { id: number; role: string; isVerified: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const act = async (patch: Record<string, unknown>) => {
    setBusy(true);
    try {
      await fetch(`/api/admin/users/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch),
      });
      router.refresh();
    } finally { setBusy(false); }
  };
  const del = async () => {
    if (!confirm("این کاربر حذف شود؟")) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
      const d = await r.json();
      if (!d.ok) alert(d.error ?? "خطا");
      router.refresh();
    } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-wrap gap-1">
      <select value={role} onChange={(e) => act({ role: e.target.value })} disabled={busy} className="rounded border border-slate-200 px-1 text-[10px]">
        <option value="user">کاربر</option>
        <option value="agency">آژانس</option>
        <option value="host">میزبان</option>
        <option value="admin">مدیر</option>
      </select>
      <button onClick={() => act({ isVerified: !isVerified })} disabled={busy} className={`rounded-md px-2 py-1 text-[10px] font-bold ${isVerified ? "bg-emerald-500 text-white" : "border border-slate-200 text-slate-600"}`}>
        {isVerified ? <Icon name="TickCircle" size={14} /> : "تایید"}
      </button>
      <button onClick={del} disabled={busy} className="rounded-md border border-rose-200 px-2 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-40">حذف</button>
    </div>
  );
}
