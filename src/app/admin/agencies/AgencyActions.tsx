"use client";

import { useRouter } from "next/navigation";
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
    <button onClick={del} disabled={busy} className="rounded-md border border-rose-200 px-2 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-40">حذف</button>
  );
}
