"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Spinner } from "@/components/Loading";
import { formatPrice } from "@/lib/format";
import { CurrencyInput } from "@/components/CurrencyInput";
import { Icon } from "@/components/Icon";
import { SelectInput, TextareaInput } from "@/components/forms";
import { OFFER_VALIDITY_OPTIONS } from "@/lib/inquiry-constants";

const VALIDITY_LABEL: Record<number, string> = {
  15: "۱۵ دقیقه", 30: "۳۰ دقیقه", 60: "۱ ساعت", 120: "۲ ساعت", 360: "۶ ساعت", 720: "۱۲ ساعت", 1440: "۲۴ ساعت",
};

export default function InquiryResponseForm({
  inquiryId, propertyId, defaultPrice, hostName, hostPhone,
}: {
  inquiryId: number; propertyId: number; defaultPrice: number; hostName: string; hostPhone: string;
}) {
  const router = useRouter();
  const [offerPrice, setOfferPrice] = useState(defaultPrice);
  const [validMinutes, setValidMinutes] = useState<number>(60);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (offerPrice <= 0) return;
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/host/inquiry-responses", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inquiryId, propertyId, offerPrice, message, hostName, hostPhone, validMinutes }),
      });
      const d = await r.json();
      if (!d.ok) setError(d.error ?? "خطا");
      else router.refresh();
    } finally { setBusy(false); }
  };

  return (
    <div className="mt-3 space-y-2 rounded-xl bg-base-200/60 p-3">
      <label className="block">
        <span className="mb-1 block text-[11px] font-bold text-base-content">پیشنهاد قیمت هر شب (تومان)</span>
        <CurrencyInput value={offerPrice} onValueChange={setOfferPrice} className="w-full font-num" />
        <div className="mt-1 text-[10px] text-base-content/65">قیمت پیش‌فرض: {formatPrice(defaultPrice)}</div>
      </label>
      <label className="block">
        <span className="mb-1 block text-[11px] font-bold text-base-content">پیشنهاد تا چه مدت معتبر باشد؟</span>
        <SelectInput value={String(validMinutes)} onChange={(e) => setValidMinutes(Number(e.target.value))} className="w-full">
          {OFFER_VALIDITY_OPTIONS.map((m) => <option key={m} value={m}>تا {VALIDITY_LABEL[m]} معتبر است</option>)}
        </SelectInput>
        <div className="mt-1 text-[10px] leading-5 text-base-content/65">پس از پایان این زمان، مسافر نمی‌تواند با این قیمت از شما رزرو کند.</div>
      </label>
      <label className="block">
        <span className="mb-1 block text-[11px] font-bold text-base-content">پیام برای مسافر</span>
        <TextareaInput value={message} onChange={(e) => setMessage(e.target.value)} rows={2} placeholder="مثلاً: اقامتگاه آماده پذیرایی است، ساعت ورود ۱۴..." className="w-full" />
      </label>
      {error ? <p role="alert" className="rounded-lg bg-error/10 p-2 text-xs text-error">{error}</p> : null}
      <button onClick={submit} disabled={busy || offerPrice <= 0} className="flex w-full items-center justify-center gap-2 rounded-lg bg-success py-2 text-xs font-bold text-white disabled:opacity-40">
        {busy ? <Spinner size={12} /> : null}
        <Icon name="TickCircle" size={16} /> اعلام آمادگی و ارسال پیشنهاد
      </button>
    </div>
  );
}
