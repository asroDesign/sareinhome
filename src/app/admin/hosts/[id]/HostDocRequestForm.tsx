"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HostDocRequestForm({ hostId }: { hostId: number }) {
  const router = useRouter(); const [title, setTitle] = useState(""); const [note, setNote] = useState(""); const [blocksActivity, setBlocks] = useState(true); const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  const request = async () => {
    if (!title.trim()) { setMessage("عنوان مدرک را بنویسید."); return; }
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/hosts/${hostId}/documents`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, note, blocksActivity }) });
      const data = await response.json(); if (!response.ok || !data.ok) throw new Error(data.error || "درخواست ثبت نشد.");
      setTitle(""); setNote(""); setMessage("درخواست مدرک برای میزبان ثبت شد."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "خطا در ثبت درخواست."); }
    finally { setBusy(false); }
  };
  return <div className="space-y-3">
    <label className="block"><span className="mb-1 block text-xs text-slate-600">عنوان مدرک یا اطلاعات جدید</span><input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder="مثلاً تأییدیه مالکیت ملک" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></label>
    <label className="block"><span className="mb-1 block text-xs text-slate-600">توضیح برای میزبان</span><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className="w-full rounded-lg border border-slate-200 p-2 text-sm" /></label>
    <label className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900"><input type="checkbox" checked={blocksActivity} onChange={(e) => setBlocks(e.target.checked)} className="mt-1" />تا زمان بارگذاری و تأیید مدرک، فعالیت میزبان متوقف شود</label>
    <button disabled={busy} onClick={request} className="w-full rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? "در حال ثبت…" : "ارسال درخواست مدرک"}</button>{message && <p className="text-xs text-slate-600">{message}</p>}
  </div>;
}
