"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaUploadField } from "@/components/MediaUploadField";

type Initial = { name: string; slug: string; dealType: string; icon: string; coverImage: string };

export default function CategoryActions({ id, initial }: { id: number; initial: Initial }) {
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState<Initial>(initial);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) { alert(result.error ?? "ذخیرهٔ دسته‌بندی انجام نشد."); return; }
      setEdit(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const del = async () => {
    if (!confirm("این دسته حذف شود؟")) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
      const d = await r.json();
      if (!d.ok) alert(d.error ?? "خطا");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  if (edit) {
    return (
      <div className="min-w-64 space-y-2">
        <input value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="w-10 rounded border border-slate-200 px-1 py-1 text-center" />
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-24 rounded border border-slate-200 px-1 py-1 text-xs" />
        <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="w-28 rounded border border-slate-200 px-1 py-1 text-xs" dir="ltr" aria-label="نامک دسته" />
        <select value={form.dealType} onChange={(e) => setForm({ ...form, dealType: e.target.value })} className="rounded border border-slate-200 px-2 py-1 text-xs"><option value="sale">فروش</option><option value="rent">اجاره</option><option value="mortgage">رهن کامل</option><option value="daily">روزانه</option><option value="preSale">پیش‌فروش</option></select>
        <MediaUploadField label="تصویر دسته‌بندی" purpose="category" value={form.coverImage} onChange={(v) => setForm({ ...form, coverImage: typeof v === "string" ? v : "" })} />
        <div className="flex gap-1"><button onClick={save} disabled={busy} className="rounded bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">ذخیره</button><button onClick={() => setEdit(false)} className="rounded border border-slate-200 px-2 py-1 text-[10px]">لغو</button></div>
      </div>
    );
  }

  return (
    <div className="flex gap-1">
      <button onClick={() => setEdit(true)} className="rounded-md border border-slate-200 px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-50">ویرایش</button>
      <button onClick={del} disabled={busy} className="rounded-md border border-rose-200 px-2 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-40">حذف</button>
    </div>
  );
}
