"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { uploadMediaFile } from "@/components/MediaUploadField";
import { aparatEmbedUrl, renderRichContent } from "@/lib/rich-content";

type Props = { value: string; onChange: (value: string) => void; purpose: "property" | "blog"; label?: string; packageId?: number };

export function RichTextEditor({ value, onChange, purpose, label = "توضیحات", packageId }: Props) {
  const area = useRef<HTMLTextAreaElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const insert = (before: string, after = "", line = false, fallback = "متن") => {
    const el = area.current;
    if (!el) return;
    const start = el.selectionStart, end = el.selectionEnd;
    const selected = value.slice(start, end);
    const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
    const next = line ? `${before}${value.slice(lineStart, start)}${selected}${after}${value.slice(end)}` : `${value.slice(0, start)}${before}${selected || fallback}${after}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => { el.focus(); const cursor = line ? start + before.length + (start - lineStart) + selected.length + after.length : start + before.length + (selected || fallback).length + after.length; el.setSelectionRange(cursor, cursor); });
  };

  const addAparat = () => {
    const url = window.prompt("پیوند ویدیوی آپارات را وارد کنید (برای نمونه aparat.com/v/شناسه):");
    if (!url) return;
    if (!aparatEmbedUrl(url)) { setError("پیوند معتبر آپارات با شناسهٔ ویدیو وارد کنید."); return; }
    setError(""); insert(`\n\n{{aparat:${url.trim()}}}\n\n`, "", false, "");
  };

  const uploadInlineImage = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const media = await uploadMediaFile(file, purpose, packageId);
      const alt = file.name.replace(/\.[^.]+$/, "").replace(/[\]\\\r\n]/g, " ");
      insert(`![${alt}](${media.url})\n\n`, "", false, "");
    } catch (e) { setError(e instanceof Error ? e.message : "بارگذاری تصویر ناموفق بود."); }
    finally { setBusy(false); if (imageInput.current) imageInput.current.value = ""; }
  };
  const openImagePicker = () => imageInput.current?.click();

  const heading2 = () => insert("## ", "", true);
  const heading3 = () => insert("### ", "", true);
  const bold = () => insert("**", "**");
  const italic = () => insert("*", "*");
  const list = () => insert("- ", "", true);
  const quote = () => insert("> ", "", true);

  return <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-3"><div className="text-sm font-bold text-slate-800">{label}</div><div className="flex rounded-xl bg-slate-100 p-1"><button type="button" onClick={() => setPreview(false)} className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${!preview ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>ویرایش</button><button type="button" onClick={() => setPreview(true)} className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${preview ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>پیش‌نمایش</button></div></div>
    <div className="flex flex-wrap items-center gap-1 border-b border-slate-100 bg-slate-50/80 p-2"><button type="button" disabled={busy} onClick={heading2} className="rounded-lg px-2.5 py-2 text-[11px] font-bold text-slate-600 hover:bg-white">تیتر ۲</button><button type="button" disabled={busy} onClick={heading3} className="rounded-lg px-2.5 py-2 text-[11px] font-bold text-slate-600 hover:bg-white">تیتر ۳</button><button type="button" disabled={busy} onClick={bold} className="rounded-lg px-2.5 py-2 text-[11px] font-bold text-slate-600 hover:bg-white">پررنگ</button><button type="button" disabled={busy} onClick={italic} className="rounded-lg px-2.5 py-2 text-[11px] font-bold text-slate-600 hover:bg-white">کج</button><button type="button" disabled={busy} onClick={list} className="rounded-lg px-2.5 py-2 text-[11px] font-bold text-slate-600 hover:bg-white">فهرست</button><button type="button" disabled={busy} onClick={quote} className="rounded-lg px-2.5 py-2 text-[11px] font-bold text-slate-600 hover:bg-white">نقل‌قول</button><span className="mx-1 h-6 border-r border-slate-200" /><button type="button" onClick={openImagePicker} disabled={busy} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-[11px] font-bold text-slate-600 hover:bg-white hover:text-emerald-800 disabled:opacity-50"><Icon name="AddSquare" size={15} /> تصویر</button><button type="button" onClick={addAparat} disabled={busy} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-[11px] font-bold text-slate-600 hover:bg-white hover:text-emerald-800 disabled:opacity-50"><Icon name="Play" size={15} /> ویدیو آپارات</button><button type="button" disabled={busy} onClick={() => { const url = window.prompt("پیوند کامل:"); if (url) insert("[", `](${url})`); }} className="rounded-lg px-2.5 py-2 text-[11px] font-bold text-slate-600 hover:bg-white hover:text-emerald-800 disabled:opacity-50">پیوند</button><input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" hidden onChange={(e) => void uploadInlineImage(e.target.files?.[0])} /></div>
    {error && <div role="alert" className="mx-4 mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>}
    {busy && <div className="mx-4 mt-3 text-xs text-slate-500">تصویر در حال بارگذاری است…</div>}
    {preview ? <div className="prose-content min-h-64 p-5" dangerouslySetInnerHTML={{ __html: renderRichContent(value) }} /> : <textarea ref={area} disabled={busy} dir="auto" value={value} onChange={(e) => onChange(e.target.value)} rows={purpose === "blog" ? 20 : 9} placeholder="متن را بنویسید. از نوار ابزار برای تیتر، فهرست، تصویر و ویدیو استفاده کنید…" className="w-full resize-y px-4 py-4 text-sm leading-8 text-slate-800 outline-none placeholder:text-slate-400 disabled:bg-slate-50" />}
    <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 bg-slate-50 px-4 py-3 text-[10px] leading-5 text-slate-500"><span>میان‌برها: **پررنگ**، ## تیتر، - فهرست</span><span>تصاویر و ویدیو در متن به‌صورت واکنش‌گرا نمایش داده می‌شوند.</span></div>
  </div>;
}
