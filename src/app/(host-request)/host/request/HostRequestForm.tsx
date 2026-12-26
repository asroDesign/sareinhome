"use client";

import { useState } from "react";
import { Spinner } from "@/components/Loading";
import { Icon } from "@/components/Icon";
import { Field, SelectField, TextField, TextareaField } from "@/components/forms";

export default function HostRequestForm({ defaults }: { defaults: { fullName: string; phone: string } }) {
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
      // Shown locally. router.refresh() would re-fetch every prefetched route and made submit feel slow.
      setSubmitted(true);
    } catch {
      setError("ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی و دوباره تلاش کنید.");
    } finally { setBusy(false); }
  };

  if (submitted) {
    return (
      <div role="status" className="card mt-6 p-6 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-box bg-warning/10 text-warning"><Icon name="Clock" size={24} /></div>
        <div className="mt-3 text-lg font-semibold text-base-content">درخواست شما در حال بررسی است</div>
        <p className="mt-2 text-sm leading-7 text-base-content/70">درخواست شما ثبت و برای مدیر ارسال شد. پس از تأیید، پنل میزبانی برای شما فعال می‌شود.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} aria-busy={busy} className="card mt-6 p-6">
      {busy ? <div role="status" aria-live="polite" className="alert alert-info mb-5 text-sm font-semibold"><Spinner size={20} />در حال ارسال درخواست میزبانی؛ لطفاً این صفحه را نبندید.</div> : null}
      {error ? <p role="alert" className="alert alert-error mb-5 text-sm leading-6">{error}</p> : null}
      {submitted ? <p role="status" className="alert alert-success mb-5 text-sm leading-6">درخواست شما با موفقیت ثبت شد و برای بررسی مدیر ارسال شد.</p> : null}
      <div className="grid gap-4 md:grid-cols-2">
        <TextField label="نام و نام خانوادگی *" required minLength={2} maxLength={200} value={form.fullName} onChange={(e) => upd("fullName", e.target.value)} autoComplete="name" />
        <TextField label="موبایل *" required type="tel" dir="ltr" inputMode="tel" autoComplete="tel" maxLength={16} value={form.phone} onChange={(e) => upd("phone", e.target.value)} inputClassName="font-num" placeholder="09xxxxxxxxx" />
        <TextField label="ایمیل" type="email" maxLength={200} value={form.email} onChange={(e) => upd("email", e.target.value)} autoComplete="email" />
        <SelectField label="نوع ملک" value={form.propertyType} onChange={(e) => upd("propertyType", e.target.value)}>
          <option value="villa">ویلا</option>
          <option value="suite">سوئیت</option>
          <option value="apartment">آپارتمان</option>
          <option value="ecolodge">اقامتگاه بومگردی</option>
          <option value="hotel">هتل / مهمانپذیر</option>
        </SelectField>
        <TextField label="شهر" value={form.city} onChange={(e) => upd("city", e.target.value)} />
        <TextField label="آدرس ملک" value={form.address} onChange={(e) => upd("address", e.target.value)} />
        <TextareaField label="سابقه میزبانی" className="md:col-span-2" value={form.experience} onChange={(e) => upd("experience", e.target.value)} rows={2} placeholder="مثلاً 3 سال میزبانی در سایت‌های دیگر..." />
        <TextareaField label="توضیحات اضافی" className="md:col-span-2" value={form.message} onChange={(e) => upd("message", e.target.value)} rows={3} placeholder="هر توضیح تکمیلی که به تایید کمک می‌کند..." />
      </div>
      <button type="submit" disabled={busy || submitted} className="btn btn-primary btn-lg mt-5 w-full gap-2">
        {busy ? <Spinner size={18} /> : null}
        {busy ? "در حال ثبت درخواست…" : submitted ? "درخواست ثبت شد" : "ارسال درخواست میزبانی"}
      </button>
    </form>
  );
}

