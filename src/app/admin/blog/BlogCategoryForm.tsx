"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaUploadField } from "@/components/MediaUploadField";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { Field, TextInput } from "@/components/forms";

/** "افزودن دسته" button. The form opens in a modal. */
export default function BlogCategoryForm() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary">
        <Icon name="Add" size={16} /> افزودن دسته
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="افزودن دسته‌بندی بلاگ" description="نام، slug و تصویر دسته مقالات را مشخص کنید.">
        <BlogCategoryFormFields onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function BlogCategoryFormFields({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!name.trim() || !slug.trim()) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/blog/categories", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug, coverImage }),
      });
      const d = await r.json();
      if (d.ok) {
        onDone();
        router.refresh();
      } else setError(d.error ?? "خطا در ثبت دسته");
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-4">
      {error ? <p role="alert" className="alert alert-error text-sm">{error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="نام دسته">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً راهنمای خرید" />
        </Field>
        <Field label="Slug (انگلیسی)">
          <TextInput value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="slug-en" className="font-mono" dir="ltr" />
        </Field>
      </div>
      <MediaUploadField label="تصویر دستهٔ مقاله" purpose="blog-category" value={coverImage} onChange={(v) => setCoverImage(typeof v === "string" ? v : "")} />
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onDone} className="btn btn-ghost">انصراف</button>
        <button type="button" onClick={submit} disabled={busy || !name || !slug} className="btn btn-primary">
          {busy ? "در حال ثبت..." : "افزودن دسته"}
        </button>
      </div>
    </div>
  );
}
