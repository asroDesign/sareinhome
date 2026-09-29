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
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const upd = (k: keyof typeof form, v: string) => setForm((current) => ({ ...current, [k]: v }));

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || submitted) return;
    if (form.fullName.trim().length < 2 || !form.phone.trim()) {
      setError("نام و شماره موبایل را کامل وارد کنید.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/host-requests", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(form),
      });
      const d = await r.json().catch(() => null) as { ok?: boolean; error?: string } | null;
      if (!r.ok || !d?.ok) {
        setError(d?.error ?? "ارسال درخواست انجام نشد. لطفاً دوباره تلاش کنید.");
        return;
      }
      setSubmitted(true);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی و دوباره تلاش کنید.");
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} aria-busy={busy} className="mt-6 rounded-3xl border border-slate-200 bg-white p-6">
      {busy ? <div role="status" aria-live="polite" className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900"><Spinner size={20} />در حال ارسال درخواست میزبانی؛ لطفاً این صفحه را نبندید.</div> : null}
      {error ? <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-800">{error}</p> : null}
      {submitted ? <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800">درخواست شما با موفقیت ثبت شد و برای بررسی مدیر ارسال شد.</p> : null}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="نام و نام خانوادگی *">
          <input required minLength={2} maxLength={200} value={form.fullName} onChange={(e) => upd("fullName", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" autoComplete="name" />
        </Field>
        <Field label="موبایل *">
          <input required type="tel" dir="ltr" inputMode="tel" autoComplete="tel" maxLength={16} value={form.phone} onChange={(e) => upd("phone", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-num" placeholder="09xxxxxxxxx" />
        </Field>
        <Field label="ایمیل">
          <input type="email" maxLength={200} value={form.email} onChange={(e) => upd("email", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" autoComplete="email" />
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
        type="submit"
        disabled={busy || submitted}
        className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 py-3 text-sm font-bold text-white shadow-sm transition hover:from-emerald-700 hover:to-teal-700 disabled:cursor-wait disabled:opacity-60"
      >
        {busy ? <Spinner size={18} /> : null}
        {busy ? "در حال ثبت درخواست…" : submitted ? "درخواست ثبت شد" : "ارسال درخواست میزبانی"}
      </button>
    </form>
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
