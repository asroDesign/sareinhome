"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Spinner } from "@/components/Loading";
import { formatPrice } from "@/lib/format";
import { CurrencyInput } from "@/components/CurrencyInput";
import { Icon } from "@/components/Icon";

export default function InquiryResponseForm({
  inquiryId, propertyId, defaultPrice, hostName, hostPhone,
}: {
  inquiryId: number; propertyId: number; defaultPrice: number; hostName: string; hostPhone: string;
}) {
  const router = useRouter();
  const [offerPrice, setOfferPrice] = useState(defaultPrice);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (offerPrice <= 0) return;
    setBusy(true);
    try {
      const r = await fetch("/api/host/inquiry-responses", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inquiryId, propertyId, offerPrice, message, hostName, hostPhone }),
      });
      const d = await r.json();
      if (!d.ok) alert(d.error ?? "خطا");
      else router.refresh();
    } finally { setBusy(false); }
  };

  return (
    <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3">
      <label className="block">
        <span className="mb-1 block text-[11px] font-bold text-slate-700">پیشنهاد قیمت هر شب (تومان)</span>
        <CurrencyInput value={offerPrice} onValueChange={setOfferPrice} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />
        <div className="mt-1 text-[10px] text-slate-400">قیمت پیش‌فرض: {formatPrice(defaultPrice)}</div>
      </label>
      <label className="block">
        <span className="mb-1 block text-[11px] font-bold text-slate-700">پیام برای مسافر</span>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={2} placeholder="مثلاً: اقامتگاه آماده پذیرایی است، ساعت ورود ۱۴..." className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
      </label>
      <button onClick={submit} disabled={busy || offerPrice <= 0} className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white disabled:opacity-40">
        {busy ? <Spinner size={12} /> : null}
        <Icon name="TickCircle" size={16} /> اعلام آمادگی و ارسال پیشنهاد
      </button>
    </div>
  );
}
