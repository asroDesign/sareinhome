"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CashReceiptButton({ id }: { id: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const receive = async () => {
    if (!confirm("دریافت نقدی این صورتحساب را ثبت کنید؟ با این کار اشتراک آژانس فعال یا تمدید می‌شود.")) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/orders/${id}/cash-receipt`, { method: "POST" });
      const result = await response.json();
      if (!response.ok || !result.ok) alert(result.error ?? "ثبت دریافت وجه انجام نشد.");
      else router.refresh();
    } catch {
      alert("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  return <button onClick={receive} disabled={busy} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[10px] font-bold text-white disabled:opacity-50">{busy ? "در حال ثبت…" : "ثبت دریافت نقدی"}</button>;
}
