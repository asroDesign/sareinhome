"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Spinner } from "@/components/Loading";

export default function HostRequestForm({ defaults }: { defaults: { fullName: string; phone: string } }) {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: defaults.fullName || "", phone: defaults.phone || "", email: "",
    propertyType: "villa", city: "", address: "", experience: "", message: "",
  });
  const [busy, setBusy] = useState(false);

  const upd = (k: keyof typeof form, v: string) => setForm({ ...form, [k]: v });

  const submit = async () => {
    if (!form.fullName || !form.phone) return;
    setBusy(true);
    try {
      const r = await fetch("/api/host-requests", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      const d = await r.json();
      if (!d.ok) alert(d.error ?? "خطا");
      else router.refresh();
    } finally { setBusy(false); }
  };

  return (
    <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="نام و نام خانوادگی *">
          <input value={form.fullName} onChange={(e) => upd("fullName", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
        </Field>
        <Field label="موبایل *">
          <input value={form.phone} onChange={(e) => upd("phone", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-num" />
        </Field>
        <Field label="ایمیل">
          <input value={form.email} onChange={(e) => upd("email", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
        </Field>
        <Field label="نوع ملک">
          <select value={form.propertyType} onChange={(e) => upd("propertyType", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm">
            <option value="villa">ویلا</option>
            <option value="suite">سوئیت</option>
            <option value="apartment">آپارتمان</option>
            <option value="ecolodge">اقامتگاه بومگردی</option>
            <option value="hotel">هتل / مهمانپذیر</option>
          </select>
        </Field>
        <Field label="شهر">
          <input value={form.city} onChange={(e) => upd("city", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
        </Field>
        <Field label="آدرس ملک">
          <input value={form.address} onChange={(e) => upd("address", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
        </Field>
        <Field label="سابقه میزبانی" full>
          <textarea value={form.experience} onChange={(e) => upd("experience", e.target.value)} rows={2} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" placeholder="مثلاً 3 سال میزبانی در سایت‌های دیگر..." />
        </Field>
        <Field label="توضیحات اضافی" full>
          <textarea value={form.message} onChange={(e) => upd("message", e.target.value)} rows={3} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" placeholder="هر توضیح تکمیلی که به تایید کمک می‌کند..." />
        </Field>
      </div>
      <button
        onClick={submit}
        disabled={busy || !form.fullName || !form.phone}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 py-3 text-sm font-bold text-white shadow-sm disabled:opacity-40"
      >
        {busy ? <Spinner size={16} /> : null}
        {busy ? "در حال ارسال..." : "📩 ارسال درخواست"}
      </button>
    </div>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <label className={`block ${full ? "md:col-span-2" : ""}`}>
      <span className="mb-2 block text-xs font-bold text-slate-700">{label}</span>
      {children}
    </label>
  );
}
