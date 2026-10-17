"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ReportActions({ id, status, propertyId }: { id: number; status: string; propertyId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const resolve = async () => {
    setBusy(true);
    try {
      await fetch(`/api/admin/reports/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "resolved" }) });
      router.refresh();
    } finally { setBusy(false); }
  };
  const archiveProp = async () => {
    if (!confirm("آگهی مربوطه آرشیو شود؟")) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/properties/${propertyId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "archived" }) });
      await fetch(`/api/admin/reports/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "resolved" }) });
      router.refresh();
    } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-wrap gap-1">
      {status === "open" ? (
        <>
          <button onClick={resolve} disabled={busy} className="rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">بررسی شد</button>
          <button onClick={archiveProp} disabled={busy} className="rounded-md bg-rose-600 px-2 py-1 text-[10px] font-bold text-white">آرشیو ملک</button>
        </>
      ) : (
        <span className="text-[10px] text-slate-400">حل شد</span>
      )}
    </div>
  );
}
