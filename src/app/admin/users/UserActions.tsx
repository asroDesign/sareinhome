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
      const response = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) { alert(data.error ?? "ذخیره تغییر انجام نشد."); return; }
      router.refresh();
    } catch {
      alert("ارتباط با سرور برقرار نشد.");
    } finally { setBusy(false); }
  };
  const del = async () => {
    if (!confirm("این کاربر حذف شود؟")) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
      const d = await r.json();
      if (!r.ok || !d.ok) { alert(d.error ?? "حذف کاربر انجام نشد."); return; }
      router.refresh();
    } catch {
      alert("ارتباط با سرور برقرار نشد.");
    } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <select aria-label="تغییر نقش کاربر" value={role} onChange={(e) => act({ role: e.target.value })} disabled={busy} className="select select-bordered select-xs min-w-24 bg-base-100">
        <option value="user">کاربر</option>
        <option value="agency">آژانس</option>
        <option value="host">میزبان</option>
        <option value="admin">مدیر</option>
      </select>
      <button onClick={() => act({ isVerified: !isVerified })} disabled={busy} aria-label={isVerified ? "برداشتن تایید کاربر" : "تایید کاربر"} className={`btn btn-xs ${isVerified ? "btn-success" : "btn-ghost border border-base-300"}`}>
        {isVerified ? <Icon name="TickCircle" size={14} /> : <><Icon name="TickCircle" size={14} /> تایید</>}
      </button>
      <button onClick={del} disabled={busy} className="btn btn-error btn-outline btn-xs"><Icon name="Trash" size={13} /> حذف</button>
    </div>
  );
}
