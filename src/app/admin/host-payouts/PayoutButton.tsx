"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { Spinner } from "@/components/Loading";
import { formatPrice } from "@/lib/format";
import { CurrencyInput } from "@/components/CurrencyInput";

export default function PayoutButton({ userId, balance }: { userId: number; balance: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(balance);
  const [note, setNote] = useState("تسویه توسط مدیر سیستم");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (balance <= 0) {
    return <span className="text-[10px] text-slate-400">بدون موجودی</span>;
  }

  const payout = async () => {
    if (amount <= 0 || amount > balance) { setError("مبلغ نامعتبر"); return; }
    setBusy(true); setError(null);
    try {
      const r = await fetch("/api/wallet", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, kind: "withdraw", amount, description: note }),
      });
      const d = await r.json();
      if (!d.ok) { setError(d.error ?? "خطا"); return; }
      setOpen(false);
      router.refresh();
    } finally { setBusy(false); }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700">
        <Icon name="MoneySend" size={12} color="white" />
        تسویه
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" style={{ zIndex: 100000 }} onClick={() => setOpen(false)}>
              <div className="w-full max-w-sm rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Icon name="MoneySend" size={18} color="#059669" variant="Bold" />
                    تسویه حساب میزبان
                  </div>
                  <button onClick={() => setOpen(false)} aria-label="بستن" className="btn btn-ghost btn-square btn-xs text-base-content/50"><Icon name="CloseSquare" size={15} /></button>
                </div>

                <div className="mb-3 rounded-xl bg-emerald-50 p-3 text-center">
                  <div className="text-xs text-emerald-800">موجودی فعلی</div>
                  <div className="mt-1 text-lg font-extrabold text-emerald-700 font-num">{formatPrice(balance)}</div>
                </div>

                <label className="mb-3 block">
                  <span className="mb-1 block text-xs font-bold text-slate-700">مبلغ تسویه (تومان)</span>
                  <CurrencyInput value={amount} onValueChange={setAmount} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />
                  <button type="button" onClick={() => setAmount(balance)} className="mt-1 text-[10px] text-emerald-700 hover:underline">پرداخت کل موجودی</button>
                </label>

                <label className="mb-3 block">
                  <span className="mb-1 block text-xs font-bold text-slate-700">یادداشت</span>
                  <input value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>

                {error ? <div className="mb-2 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{error}</div> : null}

                <button onClick={payout} disabled={busy || amount <= 0 || amount > balance} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white disabled:opacity-40">
                  {busy ? <Spinner size={14} /> : <Icon name="TickCircle" size={16} color="white" variant="Bold" />}
                  ثبت تسویه
                </button>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
