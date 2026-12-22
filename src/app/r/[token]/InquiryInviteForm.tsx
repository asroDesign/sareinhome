"use client";

import { useEffect, useState } from "react";
import { CurrencyInput } from "@/components/CurrencyInput";
import { SelectInput, TextareaInput } from "@/components/forms";
import { formatPrice, toFa } from "@/lib/format";
import { OFFER_VALIDITY_OPTIONS } from "@/lib/inquiry-constants";

export type InviteProperty = { id: number; title: string; dailyPrice: number | null; coverImage: string | null };

const VALIDITY_LABEL: Record<number, string> = {
  15: "۱۵ دقیقه", 30: "۳۰ دقیقه", 60: "۱ ساعت", 120: "۲ ساعت", 360: "۶ ساعت", 720: "۱۲ ساعت", 1440: "۲۴ ساعت",
};

export default function InquiryInviteForm({ token, properties, expiresAt }: { token: string; properties: InviteProperty[]; expiresAt: string }) {
  const [propertyId, setPropertyId] = useState(properties[0]?.id ?? 0);
  const [offerPrice, setOfferPrice] = useState(properties[0]?.dailyPrice ?? 0);
  const [validMinutes, setValidMinutes] = useState<number>(60);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<"accepted" | "rejected" | null>(null);
  const [remaining, setRemaining] = useState("");

  useEffect(() => {
    const tick = () => {
      const ms = new Date(expiresAt).getTime() - Date.now();
      if (ms <= 0) { setRemaining("پایان یافته"); return; }
      const m = Math.floor(ms / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      setRemaining(`${toFa(m)}:${toFa(String(s).padStart(2, "0"))}`);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [expiresAt]);

  const onPropertyChange = (id: number) => {
    setPropertyId(id);
    const selected = properties.find((p) => p.id === id);
    if (selected?.dailyPrice) setOfferPrice(selected.dailyPrice);
  };

  const submit = async (action: "accept" | "reject") => {
    if (action === "accept" && (!propertyId || offerPrice <= 0)) return;
    setBusy(true); setError("");
    try {
      const r = await fetch(`/api/inquiry-invites/${token}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action, propertyId, offerPrice, validMinutes, message: message || undefined,
        }),
      });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d?.ok) throw new Error(d?.error ?? "ارسال پاسخ ناموفق بود.");
      setDone(action === "accept" ? "accepted" : "rejected");
    } catch (e) {
      setError(e instanceof Error ? e.message : "ارسال پاسخ ناموفق بود.");
    } finally { setBusy(false); }
  };

  if (done === "accepted") return <p className="rounded-xl bg-success/10 p-4 text-sm font-bold text-success">پیشنهاد شما با موفقیت ثبت شد. مسافر پیشنهاد را مشاهده می‌کند.</p>;
  if (done === "rejected") return <p className="rounded-xl bg-error/10 p-4 text-sm font-bold text-error">درخواست رد شد.</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-xl bg-warning/10 px-4 py-2 text-xs font-bold text-warning">
        <span>مهلت پاسخ به این استعلام:</span>
        <span className="font-num">{remaining}</span>
      </div>
      <label className="block">
        <span className="mb-1 block text-xs font-bold">اقامتگاه</span>
        <SelectInput value={String(propertyId)} onChange={(e) => onPropertyChange(Number(e.target.value))} className="w-full">
          {properties.map((p) => <option key={p.id} value={p.id}>{p.title}{p.dailyPrice ? ` — ${formatPrice(p.dailyPrice)}/شب` : ""}</option>)}
        </SelectInput>
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-bold">قیمت پیشنهادی هر شب (تومان)</span>
        <CurrencyInput value={offerPrice} onValueChange={setOfferPrice} className="w-full font-num" />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-bold">پیشنهاد تا چه مدت معتبر باشد؟</span>
        <SelectInput value={String(validMinutes)} onChange={(e) => setValidMinutes(Number(e.target.value))} className="w-full">
          {OFFER_VALIDITY_OPTIONS.map((m) => <option key={m} value={m}>پیشنهاد تا {VALIDITY_LABEL[m]} معتبر است</option>)}
        </SelectInput>
        <span className="mt-1 block text-[11px] leading-5 text-base-content/60">پس از پایان این زمان، مسافر نمی‌تواند با این قیمت از شما رزرو کند.</span>
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-bold">پیام برای مسافر (اختیاری)</span>
        <TextareaInput value={message} onChange={(e) => setMessage(e.target.value)} rows={2} placeholder="مثلاً: ساعت ورود ۱۴، پذیرایی آماده است…" className="w-full" />
      </label>
      {error ? <p role="alert" className="rounded-xl bg-error/10 p-3 text-xs text-error">{error}</p> : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button onClick={() => void submit("accept")} disabled={busy || !propertyId || offerPrice <= 0} className="flex-1 rounded-xl bg-success py-3 text-sm font-extrabold text-white disabled:opacity-40">
          {busy ? "در حال ارسال…" : "تأیید و ارسال پیشنهاد"}
        </button>
        <button onClick={() => void submit("reject")} disabled={busy} className="flex-1 rounded-xl border border-error/40 py-3 text-sm font-extrabold text-error hover:bg-error/10">
          رد درخواست
        </button>
      </div>
    </div>
  );
}
