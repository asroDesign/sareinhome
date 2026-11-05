"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/format";
import { CurrencyInput } from "@/components/CurrencyInput";
import { Icon } from "@/components/Icon";

const RATIO = 30_000 / 1_000_000; // 30k per million

export default function Converter() {
  const [rent, setRent] = useState(0);
  const [mortgage, setMortgage] = useState(0);
  const [transferRent, setTransferRent] = useState(0);
  const [transferMortgage, setTransferMortgage] = useState(0);
  const [amount, setAmount] = useState(0);

  const rentToMortgage = () => setMortgage(Math.round(rent / RATIO));
  const mortgageToRent = () => setRent(Math.round(mortgage * RATIO));

  return (
    <div className="mt-6 space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Icon name="Wallet2" size={18} className="text-primary" /> محاسبه اجاره از رهن</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-700">رهن (تومان)</span>
            <CurrencyInput value={mortgage} onValueChange={setMortgage} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" />
          </label>
          <div className="grid place-items-center rounded-xl bg-emerald-50 p-4 text-center text-emerald-800">
            <div className="text-xs">اجاره ماهانه معادل</div>
            <div className="mt-1 text-lg font-extrabold text-emerald-700 font-num">{formatPrice(Math.round(mortgage * RATIO))}</div>
          </div>
        </div>
        <button onClick={mortgageToRent} className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">محاسبه</button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Icon name="ArrowRight2" size={18} className="text-primary" /> تبدیل اجاره به رهن</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-700">اجاره ماهانه (تومان)</span>
            <CurrencyInput value={rent} onValueChange={setRent} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" />
          </label>
          <div className="grid place-items-center rounded-xl bg-emerald-50 p-4 text-center text-emerald-800">
            <div className="text-xs">رهن معادل</div>
            <div className="mt-1 text-lg font-extrabold text-emerald-700 font-num">{formatPrice(Math.round(rent / RATIO))}</div>
          </div>
        </div>
        <button onClick={rentToMortgage} className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">محاسبه</button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Icon name="ArrowLeftRight" size={18} className="text-primary" /> جابجایی مبلغ از رهن ↔ اجاره</h2>
        <div className="mt-2 text-xs text-slate-500">می‌خواهید مبلغی از رهن را به اجاره یا برعکس منتقل کنید.</div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-700">رهن فعلی</span>
            <CurrencyInput value={transferMortgage} onValueChange={setTransferMortgage} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" />
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-700">اجاره فعلی</span>
            <CurrencyInput value={transferRent} onValueChange={setTransferRent} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" />
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-700">مبلغ جابجایی از رهن</span>
            <CurrencyInput value={amount} onValueChange={setAmount} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" />
          </label>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-xl bg-emerald-50 p-4 text-center text-emerald-800">
            <div className="text-xs">رهن جدید</div>
            <div className="mt-1 text-lg font-extrabold font-num">{formatPrice(Math.max(0, transferMortgage - amount))}</div>
          </div>
          <div className="rounded-xl bg-emerald-50 p-4 text-center text-emerald-800">
            <div className="text-xs">اجاره جدید</div>
            <div className="mt-1 text-lg font-extrabold font-num">{formatPrice(transferRent + Math.round(amount * RATIO))}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
