"use client";

import { useState } from "react";
import type { SiteSettings } from "@/lib/settings";
import { Spinner } from "@/components/Loading";
import { useRouter } from "next/navigation";
import { Icon, type IconProps } from "@/components/Icon";
import { siteThemeStyle } from "@/lib/site-theme";

const COLOR_PRESETS = [
  { name: "سبز جنگلی", value: "#244a35" },
  { name: "آبی دریا", value: "#1d4ed8" },
  { name: "بنفش", value: "#6d3fc0" },
  { name: "زرشکی", value: "#a83255" },
  { name: "فیروزه‌ای", value: "#0f766e" },
];

export default function SettingsForm({ initial }: { initial: SiteSettings }) {
  const router = useRouter();
  const [form, setForm] = useState<SiteSettings>(initial);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const upd = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setForm({ ...form, [k]: v });

  const uploadLogo = async (file?: File) => {
    if (!file) return;
    setUploading(true); setUploadError("");
    try {
      const body = new FormData(); body.append("file", file);
      const res = await fetch("/api/admin/logo", { method: "POST", body });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "بارگذاری انجام نشد");
      setForm(f => ({ ...f, siteLogoUrl: result.url })); router.refresh();
    } catch (error) { setUploadError(error instanceof Error ? error.message : "خطا در بارگذاری"); }
    finally { setUploading(false); }
  };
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
          theme_primary_color: form.themePrimaryColor,
        }),
      });
      const d = await r.json();
      if (d.ok) { setSaved(true); router.refresh(); }
      else alert(d.error ?? "خطا");
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <Section title="اطلاعات سایت" icon="Buildings2">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="نام سایت">
            <input value={form.siteName} onChange={(e) => upd("siteName", e.target.value)} className="input input-bordered input-sm w-full" />
          </Field>
          <Field label="شعار سایت">
            <input value={form.siteTagline} onChange={(e) => upd("siteTagline", e.target.value)} className="input input-bordered input-sm w-full" />
          </Field>
          <Field label="بارگذاری لوگوی سایت" full>
            <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="تصویر لوگو" disabled={uploading} onChange={e => uploadLogo(e.target.files?.[0])} className="w-full rounded-xl border border-dashed border-emerald-300 bg-emerald-50 p-4 text-sm" />
            <p className="mt-2 text-xs text-slate-500">PNG، JPEG یا WebP؛ حداکثر ۵۱۲ کیلوبایت. لوگو پس از بارگذاری ذخیره می‌شود.</p>
            {uploading && <p role="status">در حال بارگذاری…</p>}{uploadError && <p role="alert" className="text-rose-700">{uploadError}</p>}
            {form.siteLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.siteLogoUrl} alt="لوگو" className="mt-2 h-16 w-16 rounded-xl object-cover" />
            ) : null}
          </Field>
          <Field label="توضیحات سایت (SEO)" full>
            <textarea value={form.siteDescription} onChange={(e) => upd("siteDescription", e.target.value)} rows={3} className="textarea textarea-bordered min-h-24 w-full text-sm" />
          </Field>
        </div>
      </Section>

      <Section title="رنگ‌بندی سایت" icon="Palette">
        <div className="grid gap-4 md:grid-cols-2 md:items-center">
          <Field label="رنگ اصلی سایت">
            <div className="flex items-center gap-3 rounded-xl border border-base-300 bg-base-200/60 p-3">
              <input
                type="color"
                aria-label="انتخاب رنگ اصلی سایت"
                value={form.themePrimaryColor}
                onChange={(e) => upd("themePrimaryColor", e.target.value.toLowerCase())}
                className="h-12 w-16 cursor-pointer rounded-lg border border-base-300 bg-base-100 p-1"
              />
              <div>
                <div className="font-mono text-sm font-bold uppercase text-base-content">{form.themePrimaryColor}</div>
                <p className="mt-1 text-[11px] leading-5 text-base-content/60">رنگ دکمه‌ها، لینک‌ها و نشان‌های اصلی</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  aria-label={`انتخاب رنگ ${preset.name}`}
                  aria-pressed={form.themePrimaryColor === preset.value}
                  title={preset.name}
                  onClick={() => upd("themePrimaryColor", preset.value)}
                  className={`h-8 w-8 rounded-full border border-base-300 ring-offset-2 transition hover:scale-110 ${form.themePrimaryColor === preset.value ? "ring-2 ring-base-content" : ""}`}
                  style={{ backgroundColor: preset.value }}
                />
              ))}
            </div>
          </Field>
          <div className="rounded-2xl border border-base-300 bg-base-200/60 p-4" style={siteThemeStyle(form.themePrimaryColor)}>
            <div className="mb-3 text-xs font-bold text-base-content">پیش‌نمایش ترکیب رنگ</div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-content">اصلی</span>
              <span className="rounded-lg bg-primary/10 px-3 py-2 text-xs font-bold text-primary">پس‌زمینهٔ کارت</span>
              <span className="rounded-lg px-3 py-2 text-xs font-bold text-white" style={{ backgroundColor: "var(--site-footer)" }}>هدر و فوتر</span>
            </div>
            <p className="mt-3 text-[11px] leading-5 text-base-content/60">پس از ذخیره، ترکیب رنگ در صفحه‌ها، کارت‌ها، هدر، فوتر و پنل‌ها اعمال می‌شود.</p>
          </div>
        </div>
      </Section>

      <Section title="اطلاعات تماس" icon="Call">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="تلفن">
            <input value={form.sitePhone} onChange={(e) => upd("sitePhone", e.target.value)} className="input input-bordered input-sm w-full font-num" />
          </Field>
          <Field label="ایمیل">
            <input value={form.siteEmail} onChange={(e) => upd("siteEmail", e.target.value)} className="input input-bordered input-sm w-full" />
          </Field>
          <Field label="آدرس" full>
            <input value={form.siteAddress} onChange={(e) => upd("siteAddress", e.target.value)} className="input input-bordered input-sm w-full" />
          </Field>
          <Field label="ساعات کاری" full>
            <input value={form.siteWorkingHours} onChange={(e) => upd("siteWorkingHours", e.target.value)} className="input input-bordered input-sm w-full" />
          </Field>
        </div>
      </Section>

      <Section title="شبکه‌های اجتماعی" icon="Global">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="تلگرام">
            <input value={form.socialTelegram} onChange={(e) => upd("socialTelegram", e.target.value)} placeholder="https://t.me/..." className="input input-bordered input-sm w-full" />
          </Field>
          <Field label="اینستاگرام">
            <input value={form.socialInstagram} onChange={(e) => upd("socialInstagram", e.target.value)} placeholder="https://instagram.com/..." className="input input-bordered input-sm w-full" />
          </Field>
          <Field label="توییتر / X">
            <input value={form.socialTwitter} onChange={(e) => upd("socialTwitter", e.target.value)} className="input input-bordered input-sm w-full" />
          </Field>
          <Field label="لینکدین">
            <input value={form.socialLinkedin} onChange={(e) => upd("socialLinkedin", e.target.value)} className="input input-bordered input-sm w-full" />
          </Field>
        </div>
      </Section>

      <Section title="پیش‌فرض تجاری" icon="MoneyRecive">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="کمیسیون پیش‌فرض رزرو (٪)">
            <input type="number" value={form.bookingDefaultCommission || ""} onChange={(e) => upd("bookingDefaultCommission", Number(e.target.value) || 0)} className="input input-bordered input-sm w-full font-num" />
          </Field>
        </div>
      </Section>

      <div className="flex items-center gap-3">
        <button onClick={save} disabled={busy || uploading} className="btn btn-primary">
          {busy ? <Spinner size={16} /> : null}
          <Icon name="TickCircle" size={16} /> ذخیره تنظیمات
        </button>
        {saved ? <span className="inline-flex items-center gap-1 text-xs font-bold text-success"><Icon name="TickCircle" size={14} /> تنظیمات ذخیره شد</span> : null}
      </div>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: IconProps["name"]; children: React.ReactNode }) {
  return (
    <div className="card rounded-2xl border border-base-300 bg-base-100">
      <div className="card-body p-4 sm:p-5">
        <h2 className="mb-1 flex items-center gap-2 border-b border-base-300 pb-3 text-sm font-extrabold text-base-content"><Icon name={icon} size={17} className="text-primary" /> {title}</h2>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <label className={`block ${full ? "md:col-span-2" : ""}`}>
      <span className="mb-1 block text-[11px] font-bold text-base-content/65">{label}</span>
      {children}
    </label>
  );
}
