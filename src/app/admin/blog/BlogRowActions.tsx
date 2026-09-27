"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function BlogRowActions({ id, isPublished, isFeatured, slug }: { id: number; isPublished: boolean; isFeatured: boolean; slug: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const act = async (patch: Record<string, unknown>) => {
    setBusy(true);
    try {
      await fetch(`/api/admin/blog/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      router.refresh();
    } finally { setBusy(false); }
  };
  const del = async () => {
    if (!confirm("این مقاله حذف شود؟")) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/blog/${id}`, { method: "DELETE" });
      router.refresh();
    } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-wrap gap-1">
      <Link href={`/admin/blog/${id}`} className="rounded-md border border-slate-200 px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-50">ویرایش</Link>
      <button onClick={() => act({ isPublished: !isPublished })} disabled={busy} className={`rounded-md px-2 py-1 text-[10px] font-bold ${isPublished ? "bg-emerald-500 text-white" : "border border-slate-200 text-slate-600"}`}>
        {isPublished ? "منتشر" : "انتشار"}
      </button>
      <button onClick={() => act({ isFeatured: !isFeatured })} disabled={busy} className={`rounded-md px-2 py-1 text-[10px] font-bold ${isFeatured ? "bg-amber-500 text-white" : "border border-slate-200 text-slate-600"}`}>
        {isFeatured ? "★" : "☆"}
      </button>
      <Link href={`/blog/${slug}`} target="_blank" className="rounded-md border border-slate-200 px-2 py-1 text-[10px] font-bold text-slate-600">↗</Link>
      <button onClick={del} disabled={busy} className="rounded-md border border-rose-200 px-2 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-40">حذف</button>
    </div>
  );
}
