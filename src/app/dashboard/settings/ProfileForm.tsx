"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Spinner } from "@/components/Loading";
import { Icon } from "@/components/Icon";

export default function ProfileForm({ initial }: { initial: { name: string; email: string; bio: string; avatarUrl: string } }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    setBusy(true);
    setSaved(false);
    try {
      const r = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await r.json();
      if (d.ok) { setSaved(true); router.refresh(); }
      else alert(d.error ?? "خطا");
    } finally { setBusy(false); }
  };

  return (
    <div className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block md:col-span-2">
          <span className="mb-1 block text-xs font-bold text-slate-700">لینک تصویر پروفایل</span>
          <input value={form.avatarUrl} onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })} placeholder="https://..." className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          {form.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.avatarUrl} alt="" className="mt-2 h-20 w-20 rounded-full object-cover ring-2 ring-emerald-200" />
          ) : null}
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">نام و نام خانوادگی</span>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">ایمیل</span>
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        </label>
        <label className="block md:col-span-2">
          <span className="mb-1 block text-xs font-bold text-slate-700">بیوگرافی</span>
          <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={3} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        </label>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button onClick={save} disabled={busy} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white disabled:opacity-40">
          {busy ? <Spinner size={14} /> : null}
          ذخیره تغییرات
        </button>
        {saved ? <span className="inline-flex items-center gap-1 text-xs font-bold text-success"><Icon name="TickCircle" size={14} /> ذخیره شد</span> : null}
      </div>
    </div>
  );
}
