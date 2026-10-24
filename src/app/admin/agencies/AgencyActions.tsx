"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";

export default function AgencyActions({ id }: { id: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const del = async () => {
    if (!confirm("این آژانس حذف شود؟")) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/agencies/${id}`, { method: "DELETE" });
      const d = await r.json();
      if (!d.ok) alert(d.error ?? "خطا");
      router.refresh();
    } finally { setBusy(false); }
  };
  return (
    <div className="flex gap-1">
      <Link href={`/admin/agencies/${id}/edit`} className="rounded-md border border-indigo-200 px-2 py-1 text-[10px] font-bold text-indigo-700 hover:bg-indigo-50">ویرایش</Link>
      <button onClick={del} disabled={busy} className="rounded-md border border-rose-200 px-2 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-40">حذف</button>
    </div>
  );
}
