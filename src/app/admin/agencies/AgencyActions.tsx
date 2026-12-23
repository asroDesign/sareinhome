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
      <Link href={`/admin/agencies/${id}/edit`} className="btn btn-primary btn-outline btn-sm">ویرایش</Link>
      <button onClick={del} disabled={busy} className="btn btn-error btn-outline btn-sm">حذف</button>
    </div>
  );
}
