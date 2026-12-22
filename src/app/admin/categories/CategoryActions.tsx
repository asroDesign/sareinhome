"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaUploadField } from "@/components/MediaUploadField";
import { Icon, type IconProps, resolveIconName } from "@/components/Icon";
import { SelectInput, TextInput } from "@/components/forms";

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
        <label className="flex items-center gap-1"><Icon name={resolveIconName(form.icon, "House2")} size={16} className="text-primary" /><SelectInput aria-label="آیکن دسته" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value as IconProps["name"] })} className="select-bordered select-xs w-28"><option value="House2">خانه</option><option value="Buildings2">آپارتمان</option><option value="Building2">ساختمان</option><option value="LandPlot">زمین</option><option value="BedDouble">اقامتگاه</option></SelectInput></label>
        <TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-bordered input-xs w-24" aria-label="نام دسته" />
        <TextInput value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="input-bordered input-xs w-28" dir="ltr" aria-label="نامک دسته" />
        <SelectInput value={form.dealType} onChange={(e) => setForm({ ...form, dealType: e.target.value })} className="select-bordered select-xs"><option value="sale">فروش</option><option value="rent">اجاره</option><option value="mortgage">رهن کامل</option><option value="daily">روزانه</option><option value="preSale">پیش‌فروش</option></SelectInput>
        <MediaUploadField label="تصویر دسته‌بندی" purpose="category" value={form.coverImage} onChange={(v) => setForm({ ...form, coverImage: typeof v === "string" ? v : "" })} />
        <div className="flex gap-1"><button onClick={save} disabled={busy} className="btn btn-primary btn-xs">ذخیره</button><button onClick={() => setEdit(false)} className="btn btn-ghost btn-xs">لغو</button></div>
      </div>
    );
  }

  return (
    <div className="flex gap-1">
      <button onClick={() => { setForm({ ...initial, icon: resolveIconName(initial.icon, "House2") }); setEdit(true); }} className="btn btn-ghost btn-xs">ویرایش</button>
      <button onClick={del} disabled={busy} className="btn btn-error btn-outline btn-xs">حذف</button>
    </div>
  );
}
