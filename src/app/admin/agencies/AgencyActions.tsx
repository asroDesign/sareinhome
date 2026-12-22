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
      <Link href={`/admin/agencies/${id}/edit`} className="rounded-md border border-info/30 px-2 py-1 text-[10px] font-bold text-info hover:bg-info/10">ویرایش</Link>
      <button onClick={del} disabled={busy} className="rounded-md border border-error/30 px-2 py-1 text-[10px] font-bold text-error hover:bg-error/10 disabled:opacity-40">حذف</button>
    </div>
  );
}
