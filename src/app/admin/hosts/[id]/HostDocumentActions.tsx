"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HostDocumentActions({ id }: { id: number }) {
  const router = useRouter(); const [note, setNote] = useState(""); const [busy, setBusy] = useState(false);
  const review = async (decision: "approve" | "reject") => {
    if (decision === "reject" && !note.trim()) { alert("برای رد مدرک، دلیل را وارد کنید."); return; }
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/host-documents/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision, note }) });
      const data = await response.json(); if (!response.ok || !data.ok) throw new Error(data.error || "بررسی مدرک انجام نشد.");
      router.refresh();
    } catch (error) { alert(error instanceof Error ? error.message : "خطا در بررسی مدرک."); }
    finally { setBusy(false); }
  };
  return <div className="flex flex-wrap items-center gap-2"><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="یادداشت بررسی (برای رد الزامی)" className="min-w-52 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs" /><button disabled={busy} onClick={() => review("approve")} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white">تأیید</button><button disabled={busy} onClick={() => review("reject")} className="rounded-lg bg-rose-700 px-3 py-2 text-xs font-bold text-white">رد و درخواست مجدد</button></div>;
}
