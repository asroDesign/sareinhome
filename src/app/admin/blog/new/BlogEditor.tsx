"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { Spinner } from "@/components/Loading";
import { slugify, toFa } from "@/lib/format";
import { MediaUploadField } from "@/components/MediaUploadField";
import { RichTextEditor } from "@/components/RichTextEditor";
import { OfflineTinyMCEEditor } from "@/components/OfflineTinyMCEEditor";
import { SelectInput, TextInput, TextareaInput } from "@/components/forms";

type Post = {
  id?: number;
  slug: string; title: string; excerpt: string; body: string;
  coverImage: string; ogImage: string; authorName: string; authorAvatar: string;
  categoryId: number | null; tags: string[]; readingMinutes: number;
  isPublished: boolean; isFeatured: boolean; canonical: string;
  metaTitle: string; metaDescription: string; metaKeywords: string; coverAlt: string; noIndex: boolean;
};

const DEFAULT: Post = {
  slug: "", title: "", excerpt: "", body: "",
  coverImage: "", ogImage: "", authorName: "تیم املاک‌یاب", authorAvatar: "",
  categoryId: null, tags: [], readingMinutes: 4,
  isPublished: false, isFeatured: false, canonical: "",
  metaTitle: "", metaDescription: "", metaKeywords: "", coverAlt: "", noIndex: false,
};

export default function BlogEditor({
  mode, initial, categories, editorMode = "tiptap",
}: {
  mode: "create" | "edit";
  initial?: Partial<Post>;
  categories: { id: number; name: string }[];
  editorMode?: "tiptap" | "offline";
}) {
  const router = useRouter();
  const [form, setForm] = useState<Post>({ ...DEFAULT, ...initial });
  const [tagInput, setTagInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const upd = <K extends keyof Post>(k: K, v: Post[K]) => setForm((f) => ({ ...f, [k]: v }));

  const wordCount = useMemo(() => form.body.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length, [form.body]);
  const estimatedReading = Math.max(1, Math.round(wordCount / 220));

  const setTitleAndSlug = (title: string) => {
    setForm((f) => ({
      ...f,
      title,
      slug: f.slug && f.slug !== slugify(f.title) ? f.slug : slugify(title).slice(0, 80),
    }));
  };

  const addTag = () => {
    const t = tagInput.trim();
    if (!t) return;
    if (form.tags.includes(t)) { setTagInput(""); return; }
    upd("tags", [...form.tags, t]);
    setTagInput("");
  };

  const submit = async () => {
    setBusy(true); setError(null); setSaved(false);
    try {
      const endpoint = mode === "create" ? "/api/admin/blog" : `/api/admin/blog/${form.id}`;
      const method = mode === "create" ? "POST" : "PATCH";
      const r = await fetch(endpoint, {
        method, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          readingMinutes: form.readingMinutes || estimatedReading,
        }),
      });
      const d = await r.json();
      if (!d.ok) { setError(d.error ?? "خطا"); return; }
      setSaved(true);
      if (mode === "create" && d.post?.id) {
        setTimeout(() => router.push(`/admin/blog`), 500);
      }
      router.refresh();
    } catch { setError("ارتباط برقرار نشد؛ دوباره تلاش کنید."); } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      {/* Main content */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-base-content">
            <Icon name="Edit2" size={16} color="#059669" /> محتوای مقاله
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-base-content">عنوان *</span>
            <TextInput value={form.title} onChange={(e) => setTitleAndSlug(e.target.value)} className="w-full font-bold" placeholder="مثلاً: راهنمای جامع خرید ملک در سال ۱۴۰۴" />
          </label>
          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-bold text-base-content">Slug *</span>
            <TextInput value={form.slug} onChange={(e) => upd("slug", e.target.value)} placeholder="slug-en" className="w-full font-mono" />
          </label>
          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-bold text-base-content">چکیده (Excerpt)</span>
            <TextareaInput value={form.excerpt} onChange={(e) => upd("excerpt", e.target.value)} rows={2} className="w-full" placeholder="خلاصه کوتاه مقاله — این متن در کارت مقاله و متا نمایش داده می‌شود" />
          </label>
          <div className="mt-3">
            {editorMode === "offline"
              ? <OfflineTinyMCEEditor value={form.body} onChange={(body) => upd("body", body)} purpose="blog" label="متن کامل مقاله" />
              : <RichTextEditor value={form.body} onChange={(body) => upd("body", body)} purpose="blog" label="متن کامل مقاله" />}
            <div className="mt-1 flex items-center justify-between text-[11px] text-base-content/60">
              <span>{toFa(wordCount)} کلمه • تخمین مطالعه: {toFa(estimatedReading)} دقیقه</span>
            </div>
          </div>
        </div>

        {/* SEO section */}
        <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-base-content">
            <Icon name="SearchNormal1" size={16} color="#6366f1" /> تنظیمات SEO
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-base-content">Meta Title (حداکثر ۶۰ کاراکتر)</span>
            <TextInput value={form.metaTitle} onChange={(e) => upd("metaTitle", e.target.value)} maxLength={60} className="w-full" />
            <div className="mt-1 text-[10px] text-base-content/65">{toFa(form.metaTitle.length)}/۶۰</div>
          </label>
          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-bold text-base-content">Meta Description (حداکثر ۱۶۰ کاراکتر)</span>
            <TextareaInput value={form.metaDescription} onChange={(e) => upd("metaDescription", e.target.value)} maxLength={160} rows={2} className="w-full" />
            <div className="mt-1 text-[10px] text-base-content/65">{toFa(form.metaDescription.length)}/۱۶۰</div>
          </label>
          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-bold text-base-content">Meta Keywords (با ویرگول جدا کنید)</span>
            <TextInput value={form.metaKeywords} onChange={(e) => upd("metaKeywords", e.target.value)} placeholder="خرید ملک, راهنما, سرمایه‌گذاری" className="w-full" />
          </label>
          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-bold text-base-content">Canonical URL (اختیاری)</span>
            <TextInput value={form.canonical} onChange={(e) => upd("canonical", e.target.value)} placeholder="https://..." className="w-full font-mono" />
          </label>

          <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={form.noIndex} onChange={e => upd("noIndex", e.target.checked)} />عدم نمایه‌سازی در موتورهای جستجو (noindex)</label>
          <p className="mt-3 text-xs leading-6 text-base-content/60">عنوان سئو و توضیحات خالی از محتوای مقاله ساخته می‌شوند. Canonical را فقط برای نسخهٔ اصلی یک محتوای تکراری وارد کنید. پیش‌نویس‌ها در سایت عمومی نمایش داده نمی‌شوند.</p>
          {/* Google preview */}
          <div className="mt-4 rounded-xl border border-base-300 bg-base-200/60 p-4">
            <div className="text-[10px] font-bold text-base-content/60">پیش‌نمایش نتیجه جستجو</div>
            <div className="mt-2 text-[13px] text-info hover:underline cursor-pointer line-clamp-1">
              {form.metaTitle || form.title || "عنوان مقاله شما"}
            </div>
            <div className="text-[11px] text-success font-mono line-clamp-1">
              /blog/ {form.slug || "your-slug"}
            </div>
            <div className="mt-1 text-[11px] text-base-content/70 leading-6 line-clamp-2">
              {form.metaDescription || form.excerpt || "توضیحات مقاله در اینجا نمایش داده خواهد شد..."}
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <aside className="space-y-4">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <div className="mb-3 text-sm font-bold text-base-content">انتشار</div>
          <label className="mb-2 flex cursor-pointer items-center gap-2 rounded-lg p-2 text-xs hover:bg-base-200/60">
            <input type="checkbox" checked={form.isPublished} onChange={(e) => upd("isPublished", e.target.checked)} className="checkbox checkbox-primary" />
            <Icon name="Global" size={14} color="#059669" />
            <span>منتشر شود</span>
          </label>
          <label className="mb-3 flex cursor-pointer items-center gap-2 rounded-lg p-2 text-xs hover:bg-base-200/60">
            <input type="checkbox" checked={form.isFeatured} onChange={(e) => upd("isFeatured", e.target.checked)} className="checkbox checkbox-primary" />
            <Icon name="Star1" size={14} color="#f59e0b" variant="Bold" />
            <span>مقاله برجسته</span>
          </label>
          {error ? <div className="mt-2 rounded-lg bg-error/10 p-2 text-xs text-error">{error}</div> : null}
          {saved ? <div className="alert alert-success mt-2 py-2 text-xs"><Icon name="TickCircle" size={15} /> ذخیره شد</div> : null}
          <button onClick={submit} disabled={busy || !form.title || !form.slug || !form.body} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-success py-2.5 text-sm font-bold text-white disabled:opacity-40">
            {busy ? <Spinner size={14} /> : <Icon name="TickCircle" size={16} color="white" variant="Bold" />}
            {mode === "create" ? "ایجاد مقاله" : "ذخیره تغییرات"}
          </button>
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <div className="mb-3 text-sm font-bold text-base-content">دسته‌بندی</div>
          <SelectInput value={form.categoryId ?? ""} onChange={(e) => upd("categoryId", e.target.value ? Number(e.target.value) : null)} className="w-full">
            <option value="">— انتخاب کنید —</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </SelectInput>
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <div className="mb-3 text-sm font-bold text-base-content">تصاویر</div>
          <MediaUploadField label="تصویر کاور مقاله" purpose="blog" value={form.coverImage} onChange={(v) => upd("coverImage", typeof v === "string" ? v : "")} hint="JPEG، PNG، WebP، AVIF یا GIF تا ۱۲ مگابایت" />
          <label className="mt-3 block text-xs">متن جایگزین تصویر کاور<TextInput value={form.coverAlt} onChange={e => upd("coverAlt", e.target.value)} maxLength={240} className="mt-2 w-full" /></label>
          <div className="mt-3"><MediaUploadField label="تصویر شبکه‌های اجتماعی (Open Graph)" purpose="blog" value={form.ogImage} onChange={(v) => upd("ogImage", typeof v === "string" ? v : "")} hint="اختیاری؛ نسبت تصویر پیشنهادی ۱۲۰۰×۶۳۰" /></div>
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <div className="mb-3 text-sm font-bold text-base-content">برچسب‌ها (Tags)</div>
          <div className="flex flex-wrap gap-1">
            {form.tags.map((t) => (
              <span key={t} className="flex items-center gap-1 rounded-full bg-success/10 px-2 py-1 text-[10px] font-bold text-success">
                #{t}
                <button type="button" onClick={() => upd("tags", form.tags.filter((x) => x !== t))} className="text-success">×</button>
              </span>
            ))}
          </div>
          <div className="mt-2 flex gap-1">
            <TextInput value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())} placeholder="افزودن برچسب..." className="flex-1" />
            <button type="button" onClick={addTag} className="rounded-lg bg-neutral px-3 py-1.5 text-[11px] font-bold text-white">+</button>
          </div>
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <div className="mb-3 text-sm font-bold text-base-content">نویسنده</div>
          <TextInput value={form.authorName} onChange={(e) => upd("authorName", e.target.value)} placeholder="نام نویسنده" className="w-full" />
          <div className="mt-3"><MediaUploadField label="تصویر نویسنده" purpose="blog" value={form.authorAvatar} onChange={(v) => upd("authorAvatar", typeof v === "string" ? v : "")} /></div>
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <div className="mb-2 text-sm font-bold text-base-content">زمان مطالعه</div>
          <div className="flex items-center gap-2">
            <TextInput type="number" value={form.readingMinutes || ""} onChange={(e) => upd("readingMinutes", Number(e.target.value) || 0)} placeholder={String(estimatedReading)} className="w-20 font-num" />
            <span className="text-xs text-base-content/60">دقیقه (پیشنهاد: {toFa(estimatedReading)})</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
