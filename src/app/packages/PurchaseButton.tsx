"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { formatPrice, toFa } from "@/lib/format";
import { Spinner } from "@/components/Loading";
import { Icon } from "@/components/Icon";

export function PurchaseButton({ packageId, isGold, label = "خرید این پکیج" }: { packageId: number; isGold: boolean; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`mt-6 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition ${
          isGold
            ? "bg-gradient-to-l from-emerald-600 to-teal-600 text-white shadow-md hover:shadow-lg"
            : "border-2 border-slate-200 bg-white text-slate-800 hover:border-emerald-500 hover:bg-emerald-50"
        }`}
      >
        {label}
        <Icon name="ArrowLeft2" size={15} />
      </button>

      {open ? <PurchaseModal packageId={packageId} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

export function PurchaseModal({
  packageId, onClose, defaultUser,
}: {
  packageId: number;
  onClose: () => void;
  defaultUser?: { name?: string; phone?: string };
}) {
  const [name, setName] = useState(defaultUser?.name ?? "");
  const [phone, setPhone] = useState(defaultUser?.phone ?? "");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live quote (recomputes when code changes)
  const [quote, setQuote] = useState<null | { amount: number; discount: number; pkgName: string; pkgPrice: number; tax: number }>(null);
  const [codeValid, setCodeValid] = useState<null | boolean>(null);
  const [codeError, setCodeError] = useState<string | null>(null);

  // Compute initial quote on mount
  useEffect(() => {
    (async () => {
      setChecking(true);
      try {
        const r = await fetch("/api/payment/zarinpal/quote", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ packageId, discountCode: null }),
        });
        const d = await r.json();
        if (d.ok) setQuote(d);
      } catch {} finally { setChecking(false); }
    })();
  }, [packageId]);

  const applyCode = async () => {
    if (!code.trim()) return;
    setChecking(true);
    setCodeError(null);
    try {
      const r = await fetch("/api/payment/zarinpal/quote", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId, discountCode: code.trim().toUpperCase() }),
      });
      const d = await r.json();
      if (d.ok) { setQuote(d); setCodeValid(true); }
      else { setCodeValid(false); setCodeError(d.error ?? "کد نامعتبر"); }
    } finally { setChecking(false); }
  };

  const pay = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch("/api/payment/zarinpal", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId, userName: name, userPhone: phone, discountCode: code || undefined }),
      });
      const d = await r.json();
      if (d.ok) window.location.href = d.paymentUrl;
      else setError(d.error ?? "خطا در پرداخت");
    } finally { setLoading(false); }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 grid place-items-center bg-slate-900/70 p-4 backdrop-blur-sm"
      style={{ zIndex: 100000 }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-gradient-to-l from-emerald-600 to-teal-600 p-5 text-white">
          <div>
            <div className="text-xs opacity-80">خرید پکیج</div>
            <div className="text-lg font-extrabold">{quote?.pkgName ?? "..."}</div>
          </div>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-white/20 hover:bg-white/30">✕</button>
        </div>

        <div className="p-6">
          {/* Contact info */}
          <div className="mb-4 grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700">نام و نام خانوادگی</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700">شماره موبایل</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09xxxxxxxxx" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-num outline-none focus:border-emerald-500" />
            </div>
          </div>

          {/* Discount code */}
          <div className="mb-4">
            <label className="mb-1 block text-[11px] font-bold text-slate-700">کد تخفیف (اختیاری)</label>
            <div className="flex gap-2">
              <input
                value={code}
                onChange={(e) => { setCode(e.target.value.toUpperCase()); setCodeValid(null); }}
                placeholder="مثلاً WELCOME10"
                className={`flex-1 rounded-xl border px-3 py-2.5 text-sm font-mono outline-none ${
                  codeValid === true ? "border-emerald-500 bg-emerald-50" : codeValid === false ? "border-rose-500 bg-rose-50" : "border-slate-200"
                }`}
              />
              <button
                onClick={applyCode}
                disabled={checking || !code}
                className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                {checking ? <Spinner size={14} /> : "اعمال"}
              </button>
            </div>
            {codeError ? <div className="mt-1 text-[11px] text-rose-600">{codeError}</div> : null}
            {codeValid ? <div className="mt-1 text-[11px] text-emerald-600">✓ کد با موفقیت اعمال شد</div> : null}
            <div className="mt-1 text-[10px] text-slate-400">کدهای نمونه: WELCOME10 • FIRST20 • GOLD500K</div>
          </div>

          {/* Invoice preview */}
          {quote ? (
            <div className="rounded-2xl bg-slate-50 p-4">
              <div className="mb-3 flex items-center gap-1 text-[11px] font-bold text-slate-500"><Icon name="DocumentText" size={13} /> خلاصه فاکتور</div>
              <div className="space-y-2 text-xs">
                <Row label="قیمت پکیج" value={formatPrice(quote.pkgPrice)} />
                {quote.discount > 0 ? <Row label="تخفیف" value={`- ${formatPrice(quote.discount)}`} color="text-rose-600" /> : null}
                <Row label="مالیات" value={formatPrice(quote.tax)} />
                <div className="border-t border-slate-200 pt-2">
                  <Row label="مبلغ قابل پرداخت" value={formatPrice(quote.amount)} big />
                </div>
              </div>
            </div>
          ) : (
            <div className="grid h-24 place-items-center rounded-2xl bg-slate-50">
              <Spinner size={24} />
            </div>
          )}

          {error ? <div className="mt-3 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{error}</div> : null}

          {/* CTA */}
          <button
            onClick={pay}
            disabled={loading || !name || !phone || !quote}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 py-3.5 text-sm font-bold text-white shadow-md hover:shadow-lg disabled:opacity-40"
          >
            {loading ? <Spinner size={16} /> : <Icon name="Lock1" size={15} />}
            {loading ? "در حال انتقال به درگاه..." : "پرداخت با زرین‌پال"}
          </button>

          {/* Trust badges */}
          <div className="mt-3 flex items-center justify-center gap-4 text-[10px] text-slate-400">
            <span className="flex items-center gap-1"><Icon name="Lock1" size={12} /> اتصال امن SSL</span>
            <span>•</span>
            <span className="flex items-center gap-1"><Icon name="Wallet2" size={12} /> ضمانت بازگشت</span>
            <span>•</span>
            <span className="flex items-center gap-1"><Icon name="MessageQuestion" size={12} /> پشتیبانی ۲۴/۷</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

function Row({ label, value, color, big }: { label: string; value: string; color?: string; big?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={`${big ? "text-sm font-bold text-slate-800" : "text-slate-600"}`}>{label}</span>
      <span className={`font-num ${color ?? (big ? "text-lg font-extrabold text-emerald-700" : "font-bold text-slate-800")}`}>{value}</span>
    </div>
  );
}

export function usePurchaseModal() {
  const [open, setOpen] = useState(false);
  const [pkgId, setPkgId] = useState<number | null>(null);
  return {
    open,
    packageId: pkgId,
    show: (id: number) => { setPkgId(id); setOpen(true); },
    close: () => setOpen(false),
  };
}
