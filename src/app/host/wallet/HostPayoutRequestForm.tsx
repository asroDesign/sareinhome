"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CurrencyInput } from "@/components/CurrencyInput";
import { formatMoney, formatPrice } from "@/lib/format";
import { TextInput } from "@/components/forms";

export default function HostPayoutRequestForm({ available, iban, accountHolder, payoutLimit }: { available: number; iban: string | null; accountHolder: string | null; payoutLimit: number | null }) {
  const router = useRouter();
  const [amount, setAmount] = useState(Math.min(available, payoutLimit ?? available));
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/host/payouts", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, note }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) { setMessage(data.error ?? "ثبت درخواست انجام نشد."); return; }
      setMessage("درخواست تسویه ثبت شد و مبلغ تا بررسی مدیر قفل شد.");
      setNote("");
      router.refresh();
    } catch { setMessage("ارتباط با سرور برقرار نشد."); }
    finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="rounded-box bg-base-100 p-6 shadow-md">
      <h2 className="ds-title text-base-content">درخواست تسویه</h2>
      <p className="mt-1 text-sm text-base-content/70">موجودی قابل تسویه: <b>{formatMoney(available)}</b></p>
      {iban ? <div className="mt-3 rounded-box border border-success/30 bg-base-100 p-3 text-xs"><div className="text-base-content/60">حساب مقصد تأییدشده</div><b className="mt-1 block">{accountHolder}</b><span dir="ltr" className="mt-1 block font-mono">{iban.slice(0, 4)}••••••••••••••••{iban.slice(-4)}</span></div> : <p className="mt-3 rounded-field bg-warning/10 p-3 text-xs text-warning">ابتدا حساب بانکی را در پرونده احراز هویت ثبت و تأیید کنید.</p>}
      <label className="mt-4 block text-xs font-medium text-base-content">مبلغ (تومان)
        <CurrencyInput value={amount} onValueChange={setAmount} required className="mt-1 w-full font-num" />
      </label>
      {payoutLimit != null ? <p className="mt-1 text-xs text-base-content/60">سقف هر درخواست: {formatPrice(payoutLimit)}</p> : null}
      <label className="mt-3 block text-xs font-medium text-base-content">توضیح (اختیاری)
        <TextInput value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className="mt-1 w-full" />
      </label>
      {message ? <p role="status" className="mt-3 rounded-field bg-base-100 p-2 text-xs text-base-content">{message}</p> : null}
      <button disabled={busy || !iban || amount <= 0 || amount > available || (payoutLimit != null && amount > payoutLimit) || available <= 0} className="btn btn-primary mt-4 w-full">
        {busy ? "در حال ثبت…" : "ثبت درخواست و قفل مبلغ"}
      </button>
    </form>
  );
}
