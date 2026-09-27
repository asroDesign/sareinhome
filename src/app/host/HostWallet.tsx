"use client";

import { useEffect, useState } from "react";
import { formatPrice, toFa } from "@/lib/format";

type Tx = { id: number; kind: string; amount: number; balanceAfter: number; description: string | null; createdAt: string };

export default function HostWallet({ userId }: { userId: number }) {
  const [balance, setBalance] = useState(0);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [amount, setAmount] = useState(0);
  const [mode, setMode] = useState<"deposit" | "withdraw">("deposit");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = async () => {
    const r = await fetch(`/api/wallet?userId=${userId}`);
    const d = await r.json();
    if (d.ok) {
      setBalance(d.balance);
      setTxs(d.transactions);
    }
  };
  useEffect(() => { load(); }, [userId]);

  const submit = async () => {
    if (amount <= 0) return;
    setBusy(true);
    setMessage(null);
    try {
      const r = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, kind: mode, amount }),
      });
      const d = await r.json();
      if (d.ok) {
        setMessage(mode === "deposit" ? "✅ کیف پول شارژ شد" : "✅ درخواست تسویه ثبت شد");
        setAmount(0);
        await load();
      } else {
        setMessage(`❌ ${d.error ?? "خطا"}`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-3 font-bold text-slate-900">👛 کیف پول من</div>
      <div className="rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 p-4 text-white">
        <div className="text-xs opacity-80">موجودی</div>
        <div className="mt-1 text-lg font-extrabold font-num">{formatPrice(balance)}</div>
      </div>

      <div className="mt-3 flex gap-2">
        <button
          onClick={() => setMode("deposit")}
          className={`flex-1 rounded-lg py-2 text-xs font-bold ${mode === "deposit" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}
        >
          افزایش
        </button>
        <button
          onClick={() => setMode("withdraw")}
          className={`flex-1 rounded-lg py-2 text-xs font-bold ${mode === "withdraw" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}
        >
          تسویه
        </button>
      </div>

      <div className="mt-2 flex gap-2">
        <input
          type="number"
          value={amount || ""}
          onChange={(e) => setAmount(Number(e.target.value) || 0)}
          placeholder="مبلغ (تومان)"
          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-num"
        />
        <button
          onClick={submit}
          disabled={busy || amount <= 0}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
        >
          {busy ? "..." : mode === "deposit" ? "شارژ" : "برداشت"}
        </button>
      </div>
      {message ? <div className="mt-2 rounded-lg bg-slate-50 p-2 text-[11px]">{message}</div> : null}

      <div className="mt-4">
        <div className="mb-2 text-[11px] font-bold text-slate-500">آخرین تراکنش‌ها</div>
        <div className="max-h-60 space-y-1 overflow-y-auto text-[11px]">
          {txs.length === 0 ? <div className="rounded-lg bg-slate-50 p-3 text-center text-slate-400">تراکنشی موجود نیست</div> : null}
          {txs.map((t) => (
            <div key={t.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-2">
              <div>
                <div className={t.kind === "withdraw" ? "font-bold text-rose-600" : "font-bold text-emerald-600"}>
                  {kindLabel(t.kind)}
                </div>
                <div className="text-[10px] text-slate-500 line-clamp-1">{t.description}</div>
              </div>
              <div className="text-left">
                <div className="font-bold font-num">
                  {t.kind === "withdraw" ? "-" : "+"}{formatPrice(t.amount)}
                </div>
                <div className="text-[10px] text-slate-400 font-num">موجودی: {toFa(t.balanceAfter.toLocaleString("en-US"))}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function kindLabel(k: string) {
  switch (k) {
    case "deposit": return "شارژ";
    case "withdraw": return "تسویه";
    case "booking": return "درآمد رزرو";
    case "commission": return "کمیسیون";
    case "refund": return "بازگشت وجه";
    default: return k;
  }
}
