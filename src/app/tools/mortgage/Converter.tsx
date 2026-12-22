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
      <div className="rounded-2xl border border-base-300 bg-base-100 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-base-content"><Icon name="Wallet2" size={18} className="text-primary" /> محاسبه اجاره از رهن</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-base-content">رهن (تومان)</span>
            <CurrencyInput value={mortgage} onValueChange={setMortgage} className="w-full outline-none" />
          </label>
          <div className="grid place-items-center rounded-xl bg-success/10 p-4 text-center text-success">
            <div className="text-xs">اجاره ماهانه معادل</div>
            <div className="mt-1 text-lg font-extrabold text-success font-num">{formatPrice(Math.round(mortgage * RATIO))}</div>
          </div>
        </div>
        <button onClick={mortgageToRent} className="mt-3 rounded-lg bg-success px-4 py-2 text-sm font-bold text-white">محاسبه</button>
      </div>

      <div className="rounded-2xl border border-base-300 bg-base-100 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-base-content"><Icon name="ArrowRight2" size={18} className="text-primary" /> تبدیل اجاره به رهن</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-base-content">اجاره ماهانه (تومان)</span>
            <CurrencyInput value={rent} onValueChange={setRent} className="w-full outline-none" />
          </label>
          <div className="grid place-items-center rounded-xl bg-success/10 p-4 text-center text-success">
            <div className="text-xs">رهن معادل</div>
            <div className="mt-1 text-lg font-extrabold text-success font-num">{formatPrice(Math.round(rent / RATIO))}</div>
          </div>
        </div>
        <button onClick={rentToMortgage} className="mt-3 rounded-lg bg-success px-4 py-2 text-sm font-bold text-white">محاسبه</button>
      </div>

      <div className="rounded-2xl border border-base-300 bg-base-100 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-base-content"><Icon name="ArrowLeftRight" size={18} className="text-primary" /> جابجایی مبلغ از رهن ↔ اجاره</h2>
        <div className="mt-2 text-xs text-base-content/60">می‌خواهید مبلغی از رهن را به اجاره یا برعکس منتقل کنید.</div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-base-content">رهن فعلی</span>
            <CurrencyInput value={transferMortgage} onValueChange={setTransferMortgage} className="w-full outline-none" />
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-base-content">اجاره فعلی</span>
            <CurrencyInput value={transferRent} onValueChange={setTransferRent} className="w-full outline-none" />
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-base-content">مبلغ جابجایی از رهن</span>
            <CurrencyInput value={amount} onValueChange={setAmount} className="w-full outline-none" />
          </label>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-xl bg-success/10 p-4 text-center text-success">
            <div className="text-xs">رهن جدید</div>
            <div className="mt-1 text-lg font-extrabold font-num">{formatPrice(Math.max(0, transferMortgage - amount))}</div>
          </div>
          <div className="rounded-xl bg-success/10 p-4 text-center text-success">
            <div className="text-xs">اجاره جدید</div>
            <div className="mt-1 text-lg font-extrabold font-num">{formatPrice(transferRent + Math.round(amount * RATIO))}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
