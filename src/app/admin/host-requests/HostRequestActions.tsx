"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function HostRequestActions({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);

  const act = async (newStatus: string) => {
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/host-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, adminNote: note || null }),
      });
      const d = await r.json();
      if (!d.ok) alert(d.error ?? "خطا");
      setOpen(false);
      setNote("");
      router.refresh();
    } finally { setBusy(false); }
  };

  if (status !== "pending") {
    return <span className="text-[10px] text-slate-400">پاسخ داده شد</span>;
  }

  return (
    <div className="flex flex-col gap-1">
      {open ? (
        <>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="یادداشت..." className="rounded border border-slate-200 px-2 py-1 text-[10px]" />
          <div className="flex gap-1">
            <button onClick={() => act("approved")} disabled={busy} className="rounded bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">تایید</button>
            <button onClick={() => act("rejected")} disabled={busy} className="rounded bg-rose-600 px-2 py-1 text-[10px] font-bold text-white">رد</button>
            <button onClick={() => setOpen(false)} className="rounded border border-slate-200 px-2 py-1 text-[10px]">لغو</button>
          </div>
        </>
      ) : (
        <button onClick={() => setOpen(true)} className="rounded-md border border-slate-200 px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-50">
          بررسی
        </button>
      )}
    </div>
  );
}
