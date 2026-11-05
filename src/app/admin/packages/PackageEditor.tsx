"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPrice, toFa } from "@/lib/format";
import { CurrencyInput } from "@/components/CurrencyInput";
import { Icon } from "@/components/Icon";

type Pkg = {
  id?: number;
  slug: string; name: string; description?: string | null;
  price: number; taxPercent: number; discountPercent: number;
  durationDays: number; maxListings: number; maxImages: number; maxVideos: number;
  allowVirtualTour: boolean; allow3dFile: boolean; allowFeatured: boolean; allowUrgent: boolean;
  allowLadder: boolean; allowColored: boolean; allowHomeFeature: boolean; allowSlider: boolean;
  priorityBoost: number; maxCalls?: number | null; maxChats?: number | null; maxViews?: number | null;
  isActive: boolean;
};

const DEFAULT: Pkg = {
  slug: "", name: "", description: "",
  price: 0, taxPercent: 9, discountPercent: 0,
  durationDays: 30, maxListings: 1, maxImages: 5, maxVideos: 0,
  allowVirtualTour: false, allow3dFile: false, allowFeatured: false, allowUrgent: false,
  allowLadder: false, allowColored: false, allowHomeFeature: false, allowSlider: false,
  priorityBoost: 0, maxCalls: null, maxChats: null, maxViews: null,
  isActive: true,
};

export default function PackageEditor({ mode, pkg }: { mode: "create" | "edit"; pkg?: Pkg }) {
  const router = useRouter();
  const [form, setForm] = useState<Pkg>(pkg ?? DEFAULT);
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(mode === "create");

  const save = async () => {
    setBusy(true);
    try {
      const r = await fetch(mode === "create" ? "/api/admin/packages" : `/api/admin/packages/${pkg?.id}`, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await r.json();
      if (d.ok) {
        if (mode === "create") setForm(DEFAULT);
        router.refresh();
      } else alert(d.error ?? "خطا");
    } finally { setBusy(false); }
  };
  const del = async () => {
    if (!pkg?.id || !confirm("این پکیج حذف شود؟")) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/packages/${pkg.id}`, { method: "DELETE" });
      router.refresh();
    } finally { setBusy(false); }
  };

  const upd = <K extends keyof Pkg>(k: K, v: Pkg[K]) => setForm((f) => ({ ...f, [k]: v }));

  const toggleFields: Array<[keyof Pkg, string]> = [
    ["allowFeatured", "نمایش ویژه"],
    ["allowUrgent", "نمایش فوری"],
    ["allowLadder", "نردبان و ارتقا"],
    ["allowColored", "آگهی رنگی"],
    ["allowHomeFeature", "صفحه اول"],
    ["allowSlider", "اسلایدر"],
    ["allowVirtualTour", "تور مجازی"],
    ["allow3dFile", "فایل ۳ بعدی"],
    ["isActive", "فعال"],
  ];

  if (mode === "edit" && !expanded) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2 text-[11px]">
          <Stat label="آگهی" value={toFa(form.maxListings)} />
          <Stat label="تصویر" value={toFa(form.maxImages)} />
          <Stat label="ویدیو" value={toFa(form.maxVideos)} />
        </div>
        <div className="flex flex-wrap gap-1">
          {toggleFields.filter(([k]) => form[k]).map(([k, l]) => (
            <span key={k as string} className="badge badge-success badge-sm gap-1"><Icon name="TickCircle" size={12} /> {l}</span>
          ))}
        </div>
        <div className="flex gap-2 pt-2">
          <button onClick={() => setExpanded(true)} className="flex-1 rounded-lg border border-slate-200 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">ویرایش</button>
          <button onClick={del} disabled={busy} className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50">حذف</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2 md:grid-cols-2">
        <Field label="نام" v={form.name} on={(v) => upd("name", v)} />
        <Field label="Slug" v={form.slug} on={(v) => upd("slug", v)} mono />
      </div>
      <Field label="توضیحات" v={form.description ?? ""} on={(v) => upd("description", v)} textarea />
      <div className="grid gap-2 md:grid-cols-4">
        <NumField label="قیمت (تومان)" v={form.price} on={(v) => upd("price", v)} currency />
        <NumField label="مالیات ٪" v={form.taxPercent} on={(v) => upd("taxPercent", v)} />
        <NumField label="تخفیف ٪" v={form.discountPercent} on={(v) => upd("discountPercent", v)} />
        <NumField label="روز اعتبار" v={form.durationDays} on={(v) => upd("durationDays", v)} />
      </div>
      <div className="grid gap-2 md:grid-cols-4">
        <NumField label="حداکثر آگهی" v={form.maxListings} on={(v) => upd("maxListings", v)} />
        <NumField label="حداکثر تصویر" v={form.maxImages} on={(v) => upd("maxImages", v)} />
        <NumField label="حداکثر ویدیو" v={form.maxVideos} on={(v) => upd("maxVideos", v)} />
        <NumField label="بوست اولویت" v={form.priorityBoost} on={(v) => upd("priorityBoost", v)} />
      </div>
      <div className="grid gap-2 md:grid-cols-3">
        <NumField label="حداکثر تماس" v={form.maxCalls ?? 0} on={(v) => upd("maxCalls", v || null)} />
        <NumField label="حداکثر چت" v={form.maxChats ?? 0} on={(v) => upd("maxChats", v || null)} />
        <NumField label="حداکثر بازدید" v={form.maxViews ?? 0} on={(v) => upd("maxViews", v || null)} />
      </div>

      <div className="rounded-lg bg-slate-50 p-3">
        <div className="mb-2 text-[11px] font-bold text-slate-500">امکانات فعال</div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {toggleFields.map(([k, l]) => (
            <label key={k as string} className="flex cursor-pointer items-center gap-2 text-xs">
              <input type="checkbox" checked={form[k] as boolean} onChange={(e) => upd(k, e.target.checked as never)} className="h-4 w-4 accent-emerald-600" />
              {l}
            </label>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-emerald-50 p-3 text-center">
        <div className="text-[10px] text-emerald-700">مبلغ نهایی پس از تخفیف {toFa(form.discountPercent)}٪ + مالیات {toFa(form.taxPercent)}٪</div>
        <div className="mt-1 text-lg font-extrabold text-emerald-700 font-num">
          {form.price === 0 ? "رایگان" : formatPrice(Math.round(form.price * (1 - form.discountPercent / 100) * (1 + form.taxPercent / 100)))}
        </div>
      </div>

      <div className="flex gap-2">
        <button onClick={save} disabled={busy || !form.name || !form.slug} className="flex-1 rounded-lg bg-emerald-600 py-2 text-sm font-bold text-white disabled:opacity-40">
          {mode === "create" ? "+ افزودن پکیج" : "ذخیره تغییرات"}
        </button>
        {mode === "edit" ? (
          <>
            <button onClick={() => setExpanded(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold">لغو</button>
            <button onClick={del} className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-bold text-rose-600">حذف</button>
          </>
        ) : null}
      </div>
    </div>
  );
}

function Field({ label, v, on, mono, textarea }: { label: string; v: string; on: (s: string) => void; mono?: boolean; textarea?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-bold text-slate-500">{label}</span>
      {textarea ? (
        <textarea value={v} onChange={(e) => on(e.target.value)} rows={2} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
      ) : (
        <input value={v} onChange={(e) => on(e.target.value)} className={`w-full rounded-lg border border-slate-200 px-3 py-2 text-xs ${mono ? "font-mono" : ""}`} />
      )}
    </label>
  );
}
function NumField({ label, v, on, currency = false }: { label: string; v: number; on: (n: number) => void; currency?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-bold text-slate-500">{label}</span>
      {currency
        ? <CurrencyInput value={v} onValueChange={on} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-num" />
        : <input type="number" value={v || ""} onChange={(e) => on(Number(e.target.value) || 0)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-num" />}
    </label>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-2 text-center">
      <div className="text-[10px] text-slate-500">{label}</div>
      <div className="font-bold text-slate-800 font-num">{value}</div>
    </div>
  );
}
