"use client";

import { useEffect, useState } from "react";
import { formatPrice, toFa } from "@/lib/format";

type Tx = { id: number; kind: string; amount: number; balanceAfter: number; description: string | null; createdAt: string };

export default function HostWallet({ userId }: { userId: number }) {
  const [balance, setBalance] = useState(0);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let active = true;
    fetch(`/api/wallet?userId=${userId}`).then((response) => response.json()).then((data) => {
      if (!active || !data.ok) return;
      setBalance(data.balance); setTxs(data.transactions);
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [userId]);

  return (
    <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
      <div className="mb-3 font-bold text-base-content">اعتبار کیف پول</div>
      <div className="rounded-xl bg-gradient-to-br from-success to-secondary p-4 text-white">
        <div className="text-xs opacity-80">موجودی</div>
        <div className="mt-1 text-lg font-extrabold font-num">{busy ? "…" : formatPrice(balance)}</div>
      </div>
      <p className="mt-3 rounded-lg bg-base-200/60 p-3 text-[11px] leading-6 text-base-content/60">این اعتبار از بازپرداخت رزرو یا تراکنش‌های ثبت‌شده ایجاد می‌شود. برای تسویه درآمد اقامتگاه، از بخش «مالی و تسویه» در پنل میزبان اقدام کنید.</p>
      <div className="mt-4">
        <div className="mb-2 text-[11px] font-bold text-base-content/60">آخرین تراکنش‌ها</div>
        <div className="max-h-72 space-y-1 overflow-y-auto text-[11px]">
          {!busy && txs.length === 0 ? <div className="rounded-lg bg-base-200/60 p-3 text-center text-base-content/50">تراکنشی موجود نیست</div> : null}
          {txs.map((t) => <div key={t.id} className="flex items-center justify-between gap-2 rounded-lg border border-base-300 p-2">
            <div className="min-w-0"><div className={t.kind === "withdraw" ? "font-bold text-error" : "font-bold text-success"}>{kindLabel(t.kind)}</div><div className="line-clamp-1 text-[10px] text-base-content/60">{t.description}</div></div>
            <div className="shrink-0 text-left"><div className="font-bold font-num">{t.kind === "withdraw" ? "−" : "+"}{formatPrice(t.amount)}</div><div className="text-[10px] text-base-content/50 font-num">مانده: {toFa(Number(t.balanceAfter).toLocaleString("en-US"))}</div></div>
          </div>)}
        </div>
      </div>
    </div>
  );
}

function kindLabel(kind: string) {
  const values: Record<string, string> = { deposit: "شارژ کیف پول", withdraw: "برداشت", booking: "درآمد رزرو", commission: "کمیسیون", refund: "بازپرداخت رزرو" };
  return values[kind] ?? kind;
}
