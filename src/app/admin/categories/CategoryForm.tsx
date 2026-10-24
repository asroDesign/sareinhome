"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaUploadField } from "@/components/MediaUploadField";

export default function CategoryForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [dealType, setDealType] = useState("sale");
  const [icon, setIcon] = useState("🏠");
  const [coverImage, setCoverImage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!name.trim() || !slug.trim()) return;
    setBusy(true);
    try {
      const r = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug, dealType, icon, coverImage }),
      });
      const d = await r.json();
      if (d.ok) {
        setName(""); setSlug(""); setIcon("🏠"); setCoverImage("");
        router.refresh();
      } else alert(d.error ?? "خطا");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-3 md:grid-cols-[80px_1fr_1fr_180px_120px]">
      <input value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="🏠" className="rounded-lg border border-slate-200 px-3 py-2 text-center text-lg" />
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="نام دسته (فارسی)" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
      <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="slug-en" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono" />
      <select value={dealType} onChange={(e) => setDealType(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
        <option value="sale">فروش</option>
        <option value="rent">اجاره</option>
        <option value="mortgage">رهن کامل</option>
        <option value="daily">اجاره روزانه</option>
        <option value="preSale">پیش‌فروش</option>
      </select>
      <div className="md:col-span-4"><MediaUploadField label="تصویر دسته‌بندی" purpose="category" value={coverImage} onChange={(v) => setCoverImage(typeof v === "string" ? v : "")} hint="تصویر دسته در صفحهٔ اصلی و فهرست دسته‌بندی‌ها نمایش داده می‌شود." /></div>
      <button onClick={submit} disabled={busy || !name || !slug} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
        + افزودن
      </button>
    </div>
  );
}
