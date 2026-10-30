"use client";

import { useMemo, useState } from "react";
import { formatPrice, toFa } from "@/lib/format";
import { CurrencyInput } from "@/components/CurrencyInput";

type Mode = "sale" | "rent" | "mortgage" | "daily" | "preSale";

export default function Calculator() {
  const [mode, setMode] = useState<Mode>("sale");
  const [price, setPrice] = useState<number>(0);
  const [rent, setRent] = useState<number>(0);
  const [mortgage, setMortgage] = useState<number>(0);
  const [nights, setNights] = useState<number>(1);
  const [taxPercent, setTaxPercent] = useState<number>(9);

  const result = useMemo(() => {
    let base = 0;
    switch (mode) {
      case "sale":
      case "preSale":
        base = Math.round(price * 0.005); // 0.5%
        break;
      case "rent":
        // ~25% of one month's rent + 25% of mortgage's effective rent (mortgage/1_000_000 * 30_000)
        base = Math.round(rent * 0.25 + (mortgage / 1_000_000) * 30_000 * 0.25);
        break;
      case "mortgage":
        base = Math.round((mortgage / 1_000_000) * 30_000 * 0.25);
        break;
      case "daily":
        base = Math.round(price * nights * 0.1); // ۱۰٪ رزرو روزانه
        break;
    }
    const tax = Math.round(base * (taxPercent / 100));
    return { base, tax, total: base + tax };
  }, [mode, price, rent, mortgage, nights, taxPercent]);

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap gap-2">
        {(["sale", "rent", "mortgage", "daily", "preSale"] as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              mode === m ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700"
            }`}
          >
            {m === "sale" ? "خرید و فروش" : m === "rent" ? "رهن و اجاره" : m === "mortgage" ? "رهن کامل" : m === "daily" ? "رزرو روزانه" : "پیش‌فروش"}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {(mode === "sale" || mode === "preSale") && (
          <NumberField label="قیمت کل معامله (تومان)" value={price} onChange={setPrice} currency />
        )}
        {(mode === "rent" || mode === "mortgage") && (
          <NumberField label="مبلغ ودیعه / رهن (تومان)" value={mortgage} onChange={setMortgage} currency />
        )}
        {mode === "rent" && <NumberField label="اجاره ماهانه (تومان)" value={rent} onChange={setRent} currency />}
        {mode === "daily" && (
          <>
            <NumberField label="اجاره هر شب (تومان)" value={price} onChange={setPrice} currency />
            <NumberField label="تعداد شب" value={nights} onChange={setNights} />
          </>
        )}
        <NumberField label={`مالیات (${toFa(taxPercent)}٪)`} value={taxPercent} onChange={setTaxPercent} />
      </div>

      <div className="mt-6 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-6 text-white">
        <div className="flex items-center justify-between border-b border-white/20 pb-3 text-sm">
          <span>حق‌الزحمه پایه</span>
          <span className="font-bold font-num">{formatPrice(result.base)}</span>
        </div>
        <div className="mt-3 flex items-center justify-between border-b border-white/20 pb-3 text-sm">
          <span>مالیات ارزش افزوده</span>
          <span className="font-bold font-num">{formatPrice(result.tax)}</span>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="font-bold">مجموع قابل پرداخت</span>
          <span className="text-xl font-extrabold font-num">{formatPrice(result.total)}</span>
        </div>
      </div>
    </div>
  );
}

function NumberField({ label, value, onChange, currency = false }: { label: string; value: number; onChange: (n: number) => void; currency?: boolean }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold text-slate-700">{label}</span>
      {currency
        ? <CurrencyInput value={value} onValueChange={onChange} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" />
        : <input type="number" value={value || ""} onChange={(e) => onChange(Number(e.target.value) || 0)} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" />}
    </label>
  );
}
