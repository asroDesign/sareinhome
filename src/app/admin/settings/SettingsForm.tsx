"use client";

import { useState } from "react";
import type { SiteSettings } from "@/lib/settings";
import { Spinner } from "@/components/Loading";
import { useRouter } from "next/navigation";

export default function SettingsForm({ initial }: { initial: SiteSettings }) {
  const router = useRouter();
  const [form, setForm] = useState<SiteSettings>(initial);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const upd = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setForm({ ...form, [k]: v });

  const save = async () => {
    setBusy(true);
    setSaved(false);
    try {
      const r = await fetch("/api/admin/settings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          site_name: form.siteName,
          site_tagline: form.siteTagline,
          site_description: form.siteDescription,
          site_logo_url: form.siteLogoUrl,
          site_phone: form.sitePhone,
          site_email: form.siteEmail,
          site_address: form.siteAddress,
          site_working_hours: form.siteWorkingHours,
          social_telegram: form.socialTelegram,
          social_instagram: form.socialInstagram,
          social_twitter: form.socialTwitter,
          social_linkedin: form.socialLinkedin,
          booking_default_commission: form.bookingDefaultCommission,
        }),
      });
      const d = await r.json();
      if (d.ok) { setSaved(true); router.refresh(); }
      else alert(d.error ?? "خطا");
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <Section title="🏢 اطلاعات سایت">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="نام سایت">
            <input value={form.siteName} onChange={(e) => upd("siteName", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </Field>
          <Field label="شعار سایت">
            <input value={form.siteTagline} onChange={(e) => upd("siteTagline", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </Field>
          <Field label="لینک لوگو" full>
            <input value={form.siteLogoUrl} onChange={(e) => upd("siteLogoUrl", e.target.value)} placeholder="https://.../logo.png" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            {form.siteLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.siteLogoUrl} alt="لوگو" className="mt-2 h-16 w-16 rounded-xl object-cover" />
            ) : null}
          </Field>
          <Field label="توضیحات سایت (SEO)" full>
            <textarea value={form.siteDescription} onChange={(e) => upd("siteDescription", e.target.value)} rows={3} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </Field>
        </div>
      </Section>

      <Section title="📞 اطلاعات تماس">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="تلفن">
            <input value={form.sitePhone} onChange={(e) => upd("sitePhone", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />
          </Field>
          <Field label="ایمیل">
            <input value={form.siteEmail} onChange={(e) => upd("siteEmail", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </Field>
          <Field label="آدرس" full>
            <input value={form.siteAddress} onChange={(e) => upd("siteAddress", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </Field>
          <Field label="ساعات کاری" full>
            <input value={form.siteWorkingHours} onChange={(e) => upd("siteWorkingHours", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </Field>
        </div>
      </Section>

      <Section title="🌐 شبکه‌های اجتماعی">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="تلگرام">
            <input value={form.socialTelegram} onChange={(e) => upd("socialTelegram", e.target.value)} placeholder="https://t.me/..." className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </Field>
          <Field label="اینستاگرام">
            <input value={form.socialInstagram} onChange={(e) => upd("socialInstagram", e.target.value)} placeholder="https://instagram.com/..." className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </Field>
          <Field label="توییتر / X">
            <input value={form.socialTwitter} onChange={(e) => upd("socialTwitter", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </Field>
          <Field label="لینکدین">
            <input value={form.socialLinkedin} onChange={(e) => upd("socialLinkedin", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </Field>
        </div>
      </Section>

      <Section title="💰 پیش‌فرض تجاری">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="کمیسیون پیش‌فرض رزرو (٪)">
            <input type="number" value={form.bookingDefaultCommission || ""} onChange={(e) => upd("bookingDefaultCommission", Number(e.target.value) || 0)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />
          </Field>
        </div>
      </Section>

      <div className="flex items-center gap-3">
        <button onClick={save} disabled={busy} className="flex items-center gap-2 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 px-6 py-3 text-sm font-bold text-white shadow-sm disabled:opacity-50">
          {busy ? <Spinner size={16} /> : null}
          ذخیره تنظیمات
        </button>
        {saved ? <span className="text-xs font-bold text-emerald-600">✓ تنظیمات ذخیره شد</span> : null}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-3 border-b border-slate-100 pb-2 text-sm font-extrabold text-slate-800">{title}</div>
      {children}
    </div>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <label className={`block ${full ? "md:col-span-2" : ""}`}>
      <span className="mb-1 block text-[11px] font-bold text-slate-500">{label}</span>
      {children}
    </label>
  );
}
