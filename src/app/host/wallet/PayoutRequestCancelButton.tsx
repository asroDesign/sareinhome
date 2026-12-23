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
  return <button type="button" onClick={cancel} disabled={busy} className="btn btn-secondary btn-outline btn-sm mt-2">{busy ? "…" : "لغو درخواست"}</button>;
}
