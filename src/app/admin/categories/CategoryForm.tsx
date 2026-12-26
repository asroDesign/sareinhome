"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaUploadField } from "@/components/MediaUploadField";
import { Icon, type IconProps } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { Field, SelectInput, TextInput } from "@/components/forms";

/** "افزودن دسته جدید" button. The form opens in a modal instead of sitting on the page. */
export default function CategoryForm() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary">
        <Icon name="Add" size={16} /> افزودن دسته جدید
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="افزودن دسته جدید" description="نام، نشانی و نوع معامله دسته را مشخص کنید.">
        <CategoryFormFields onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function CategoryFormFields({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [dealType, setDealType] = useState("sale");
  const [icon, setIcon] = useState<IconProps["name"]>("House2");
  const [coverImage, setCoverImage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!name.trim() || !slug.trim()) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug, dealType, icon, coverImage }),
      });
      const d = await r.json();
      if (d.ok) {
        onDone();
        router.refresh();
      } else setError(d.error ?? "خطا در ثبت دسته");
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4">
      {error ? <p role="alert" className="alert alert-error text-sm">{error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="نام دسته (فارسی)">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً آپارتمان" />
        </Field>
        <Field label="Slug (انگلیسی)">
          <TextInput value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="slug-en" className="font-mono" dir="ltr" />
        </Field>
        <Field label="نوع معامله">
          <SelectInput value={dealType} onChange={(e) => setDealType(e.target.value)}>
            <option value="sale">فروش</option>
            <option value="rent">اجاره</option>
            <option value="mortgage">رهن کامل</option>
            <option value="daily">اجاره روزانه</option>
            <option value="preSale">پیش‌فروش</option>
          </SelectInput>
        </Field>
        <Field label="آیکون">
          <label className="flex items-center gap-2">
            <Icon name={icon} size={18} className="shrink-0 text-primary" />
            <SelectInput aria-label="آیکن دسته" value={icon} onChange={(e) => setIcon(e.target.value as IconProps["name"])} className="w-full">
              <option value="House2">خانه</option>
              <option value="Buildings2">آپارتمان</option>
              <option value="Building2">ساختمان</option>
              <option value="LandPlot">زمین</option>
              <option value="BedDouble">اقامتگاه</option>
            </SelectInput>
          </label>
        </Field>
      </div>
      <MediaUploadField label="تصویر دسته‌بندی" purpose="category" value={coverImage} onChange={(v) => setCoverImage(typeof v === "string" ? v : "")} hint="تصویر دسته در صفحهٔ اصلی و فهرست دسته‌بندی‌ها نمایش داده می‌شود." />
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onDone} className="btn btn-ghost">انصراف</button>
        <button type="button" onClick={submit} disabled={busy || !name || !slug} className="btn btn-primary">
          {busy ? "در حال ثبت..." : "افزودن دسته"}
        </button>
      </div>
    </div>
  );
}
