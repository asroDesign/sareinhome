"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";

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
      <Link href={`/admin/blog/${id}`} className="rounded-md border border-base-300 px-2 py-1 text-[10px] font-bold text-base-content hover:bg-base-200/60">ویرایش</Link>
      <button onClick={() => act({ isPublished: !isPublished })} disabled={busy} className={`rounded-md px-2 py-1 text-[10px] font-bold ${isPublished ? "bg-success text-white" : "border border-base-300 text-base-content/70"}`}>
        {isPublished ? "منتشر" : "انتشار"}
      </button>
      <button onClick={() => act({ isFeatured: !isFeatured })} disabled={busy} aria-label={isFeatured ? "حذف از ویژه‌ها" : "ویژه‌کردن"} className={`btn btn-square btn-xs ${isFeatured ? "btn-warning" : "btn-ghost"}`}>
        <Icon name="Star1" size={14} variant={isFeatured ? "Bold" : "Linear"} />
      </button>
      <Link href={`/blog/${slug}`} target="_blank" aria-label="مشاهده مقاله در سایت" className="btn btn-ghost btn-square btn-xs"><Icon name="Global" size={14} /></Link>
      <button onClick={del} disabled={busy} className="rounded-md border border-error/30 px-2 py-1 text-[10px] font-bold text-error hover:bg-error/10 disabled:opacity-40">حذف</button>
    </div>
  );
}
