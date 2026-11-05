"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";

export default function PropertyRowActions({
  id, status, isFeatured, isVerified,
}: {
  id: number; status: string; isFeatured: boolean; isVerified: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const act = async (patch: Record<string, unknown>) => {
    setBusy(true);
    try {
      await fetch(`/api/admin/properties/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const del = async () => {
    if (!confirm("این آگهی حذف شود؟")) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/properties/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-1">
      <Link href={`/admin/properties/${id}/edit`} className="rounded-md border border-indigo-200 px-2 py-1 text-[10px] font-bold text-indigo-700 hover:bg-indigo-50">ویرایش</Link>
      {status === "pending" ? (
        <button onClick={() => act({ status: "published" })} disabled={busy} className="rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-700 disabled:opacity-40">تایید</button>
      ) : null}
      {status === "published" ? (
        <button onClick={() => act({ status: "archived" })} disabled={busy} className="rounded-md bg-slate-500 px-2 py-1 text-[10px] font-bold text-white hover:bg-slate-600 disabled:opacity-40">آرشیو</button>
      ) : null}
      {status !== "published" && status !== "pending" ? (
        <button onClick={() => act({ status: "published" })} disabled={busy} className="rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-700 disabled:opacity-40">انتشار</button>
      ) : null}
      {status !== "rejected" ? (
        <button onClick={() => act({ status: "rejected" })} disabled={busy} className="rounded-md bg-rose-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-700 disabled:opacity-40">رد</button>
      ) : null}
      <button onClick={() => act({ isFeatured: !isFeatured })} disabled={busy} className={`btn btn-xs ${isFeatured ? "btn-warning" : "btn-ghost"}`}>
        <Icon name="Star1" size={13} variant={isFeatured ? "Bold" : "Linear"} /> ویژه
      </button>
      <button onClick={() => act({ isVerified: !isVerified })} disabled={busy} className={`btn btn-xs ${isVerified ? "btn-success" : "btn-ghost"}`}>
        {isVerified ? <Icon name="TickCircle" size={13} /> : null} تایید
      </button>
      <button onClick={del} disabled={busy} className="rounded-md border border-rose-200 px-2 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-40">حذف</button>
    </div>
  );
}
