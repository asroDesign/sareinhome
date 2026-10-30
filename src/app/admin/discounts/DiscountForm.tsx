"use client";
import { JalaliDatePicker } from "@/components/JalaliDatePicker";
import { CurrencyInput } from "@/components/CurrencyInput";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DiscountForm({ packages }: { packages: { id: number; name: string }[] }) {
  const router = useRouter();
  const [code, setCode] = useState(""); const [kind, setKind] = useState<"percent" | "fixed">("percent");
  const [amount, setAmount] = useState(10); const [usageLimit, setUsageLimit] = useState(0);
  const [minPurchase, setMinPurchase] = useState(0); const [maxDiscount, setMaxDiscount] = useState(0);
  const [packageId, setPackageId] = useState(0); const [expiresAt, setExpiresAt] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!code.trim() || !amount) return;
    setBusy(true);
    try {
      const r = await fetch("/api/admin/discounts", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.toUpperCase(), kind, amount,
          usageLimit: usageLimit || null,
          minPurchase: minPurchase || null,
          maxDiscount: maxDiscount || null,
          packageId: packageId || null,
          expiresAt: expiresAt || null,
        }),
      });
      const d = await r.json();
      if (d.ok) {
        setCode(""); setAmount(10); setUsageLimit(0); setMinPurchase(0); setMaxDiscount(0); setPackageId(0); setExpiresAt("");
        router.refresh();
      } else alert(d.error ?? "خطا");
    } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-2 md:grid-cols-4">
      <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="مثلاً: WELCOME10" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono" />
      <select value={kind} onChange={(e) => setKind(e.target.value as "percent" | "fixed")} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
        <option value="percent">درصدی</option>
        <option value="fixed">مبلغ ثابت</option>
      </select>
      {kind === "fixed"
        ? <CurrencyInput value={amount} onValueChange={setAmount} placeholder="مبلغ تخفیف (تومان)" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />
        : <input type="number" value={amount || ""} onChange={(e) => setAmount(Number(e.target.value) || 0)} placeholder="درصد تخفیف" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />}
      <input type="number" value={usageLimit || ""} onChange={(e) => setUsageLimit(Number(e.target.value) || 0)} placeholder="محدودیت استفاده" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />
      <CurrencyInput value={minPurchase} onValueChange={setMinPurchase} placeholder="حداقل خرید (تومان)" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />
      <CurrencyInput value={maxDiscount} onValueChange={setMaxDiscount} placeholder="سقف تخفیف (تومان)" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />
      <select value={packageId} onChange={(e) => setPackageId(Number(e.target.value))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
        <option value={0}>همه پکیج‌ها</option>
        {packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <JalaliDatePicker value={expiresAt} onChange={setExpiresAt} placeholder="تاریخ انقضا" />
      <button onClick={submit} disabled={busy || !code} className="md:col-span-4 rounded-lg bg-emerald-600 py-2 text-sm font-bold text-white disabled:opacity-40">+ ایجاد کد تخفیف</button>
    </div>
  );
}
