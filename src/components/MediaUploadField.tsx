"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { OptimizedImage } from "@/components/OptimizedImage";

export async function uploadMediaFile(file: File, purpose: string, packageId?: number) {
  const body = new FormData();
  body.set("file", file);
  body.set("purpose", purpose);
  if (packageId) body.set("packageId", String(packageId));
  const response = await fetch("/api/media/upload", { method: "POST", body });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.error || "بارگذاری فایل انجام نشد.");
  return result as { ok: true; id: string; url: string; mimeType: string; name: string; size: number };
}

type Props = {
  label: string;
  purpose: "property" | "property-video" | "property-pdf" | "blog" | "category" | "blog-category";
  value: string | string[];
  onChange: (value: string | string[]) => void;
  multiple?: boolean;
  maxFiles?: number;
  packageId?: number;
  hint?: string;
};

export function MediaUploadField({ label, purpose, value, onChange, multiple = false, maxFiles = 1, packageId, hint }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const values = multiple ? (Array.isArray(value) ? value : []) : (typeof value === "string" && value ? [value] : []);
  const video = purpose === "property-video";
  const document = purpose === "property-pdf";

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setError("");
    const room = Math.max(0, maxFiles - values.length);
    if (!room) { setBusy(false); setError(`حداکثر ${maxFiles} فایل قابل انتخاب است.`); return; }
    const next = [...values];
    try {
      for (const file of Array.from(files).slice(0, room)) {
        const result = await uploadMediaFile(file, purpose, packageId);
        next.push(result.url);
        // Keep successful files in the form even if a later file in the same
        // selection fails to upload.
        onChange(multiple ? [...next] : next[0] ?? "");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "بارگذاری فایل انجام نشد.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const remove = (index: number) => {
    const next = values.filter((_, i) => i !== index);
    onChange(multiple ? next : "");
  };

  return <div className="space-y-2">
    <div className="flex flex-wrap items-end justify-between gap-2"><div><div className="text-xs font-bold text-base-content">{label}{multiple ? ` (${values.length}/${maxFiles})` : ""}</div>{hint && <p className="mt-1 text-[10px] leading-5 text-base-content/60">{hint}</p>}</div><button type="button" disabled={busy || values.length >= maxFiles} onClick={() => input.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-base-300 bg-base-100 px-3 py-2 text-xs font-bold text-base-content transition hover:border-success/30 hover:bg-success/10 disabled:opacity-50"><Icon name={video ? "Play" : "AddSquare"} size={15} />{busy ? "در حال بارگذاری…" : video ? "بارگذاری ویدیو" : "انتخاب فایل"}</button></div>
    <input ref={input} type="file" accept={document ? "application/pdf,.pdf" : video ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp,image/avif,image/gif"} multiple={multiple} hidden onChange={(e) => void upload(e.target.files)} />
    {error && <div role="alert" className="rounded-lg bg-error/10 px-3 py-2 text-xs text-error">{error}</div>}
    {values.length > 0 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{values.map((url, index) => <div key={`${url}-${index}`} className={`group relative overflow-hidden rounded-xl border border-base-300 ${document ? "bg-base-100" : "bg-base-200/60"}`}>{document ? <div className="flex min-h-32 flex-col items-center justify-center gap-2 p-4 text-center"><Icon name="DocumentText" size={30} color="#dc2626" /><span className="text-xs font-bold text-base-content">فایل PDF بروشور</span><a href={url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-success underline">مشاهده فایل</a></div> : video ? <video src={url} controls preload="metadata" className="aspect-video w-full object-cover" /> : <OptimizedImage src={url} alt={`${label} ${index + 1}`} width={640} height={360} sizes="(max-width: 640px) 50vw, 33vw" className="aspect-video w-full object-cover" />}<button type="button" onClick={() => remove(index)} className="absolute left-2 top-2 rounded-lg bg-neutral/75 px-2 py-1 text-[10px] font-bold text-white opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">حذف</button></div>)}</div>}
  </div>;
}
