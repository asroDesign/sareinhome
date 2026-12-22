"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function PayoutRequestCancelButton({ id }: { id: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const cancel = async () => {
    if (!window.confirm("درخواست تسویه لغو و مبلغ به موجودی قابل تسویه برگردانده شود؟")) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/host/payouts/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok || !data.ok) window.alert(data.error ?? "لغو درخواست انجام نشد.");
      else router.refresh();
    } finally { setBusy(false); }
  };
  return <button type="button" onClick={cancel} disabled={busy} className="mt-2 rounded-lg border border-base-300 px-2.5 py-1 text-[10px] font-bold text-base-content/70 disabled:opacity-50">{busy ? "…" : "لغو درخواست"}</button>;
}
