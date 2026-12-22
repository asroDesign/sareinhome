"use client";

import { useEffect, useMemo, useState } from "react";
import {
  JALALI_MONTHS, JALALI_WEEKDAYS_SHORT,
  gregorianToJalali, jalaliMonthLength, jalaliToGregorian, jalaliToISODate,
} from "@/lib/jalali";
import { formatPrice, toFa } from "@/lib/format";
import { Spinner } from "@/components/Loading";
import { CurrencyInput } from "@/components/CurrencyInput";
import { Icon } from "@/components/Icon";
import { SelectInput, TextInput } from "@/components/forms";

type Override = { id: number; date: string; price: number; isBlocked: boolean; requiresApproval: boolean; commissionOnly: boolean; note: string | null };

export default function HostCalendarClient({ propertyId, defaultPrice, title }: { propertyId: number; defaultPrice: number; title: string }) {
  const today = useMemo(() => gregorianToJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()), []);
  const todayISO = useMemo(() => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()), []);
  const [viewY, setViewY] = useState(today.jy);
  const [viewM, setViewM] = useState(today.jm);
  const [overrides, setOverrides] = useState<Record<string, Override>>({});
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rangeFrom, setRangeFrom] = useState("");
  const [rangeTo, setRangeTo] = useState("");
  const [selectionMode, setSelectionMode] = useState<"single" | "range">("single");
  const [busy, setBusy] = useState(false);

  // Form for bulk update
  const [price, setPrice] = useState(defaultPrice);
  const [isBlocked, setIsBlocked] = useState(false);
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [commissionOnly, setCommissionOnly] = useState(false);
  const [note, setNote] = useState("");

  const monthQuery = `from=${jalaliToISODate(viewY, viewM, 1)}&to=${jalaliToISODate(viewY, viewM, jalaliMonthLength(viewY, viewM))}`;
  const load = async () => {
    const res = await fetch(`/api/host/calendar?propertyId=${propertyId}&${monthQuery}`);
    const d = await res.json();
    if (d.ok) {
      const map: Record<string, Override> = {};
      for (const o of d.overrides as Override[]) map[o.date] = o;
      setOverrides(map);
    }
  };
  useEffect(() => {
    let active = true;
    fetch(`/api/host/calendar?propertyId=${propertyId}&${monthQuery}`).then((res) => res.json()).then((d) => {
      if (!active || !d.ok) return;
      const map: Record<string, Override> = {};
      for (const o of d.overrides as Override[]) map[o.date] = o;
      setOverrides(map);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [propertyId, monthQuery]);

  const daysInMonth = jalaliMonthLength(viewY, viewM);
  const firstG = jalaliToGregorian(viewY, viewM, 1);
  const firstJs = new Date(firstG.gy, firstG.gm - 1, firstG.gd);
  const firstColumn = (firstJs.getDay() + 1) % 7;

  const cells: Array<{ jd: number; iso: string } | null> = [];
  for (let i = 0; i < firstColumn; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push({ jd: d, iso: jalaliToISODate(viewY, viewM, d) });

  const toggleCell = (iso: string) => {
    const n = new Set(selected);
    if (n.has(iso)) n.delete(iso); else n.add(iso);
    setSelected(n);
  };

  const selectRangeCell = (iso: string) => {
    if (!rangeFrom || rangeTo) {
      setRangeFrom(iso);
      setRangeTo("");
      setSelected((current) => new Set([...current, iso]));
      return;
    }
    const from = iso < rangeFrom ? iso : rangeFrom;
    const to = iso < rangeFrom ? rangeFrom : iso;
    setRangeFrom(from);
    setRangeTo(to);
    const next = new Set(selected);
    const start = new Date(`${from}T00:00:00Z`);
    const end = new Date(`${to}T00:00:00Z`);
    for (const day = new Date(start); day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
      const date = day.toISOString().slice(0, 10);
      if (date >= todayISO) next.add(date);
    }
    setSelected(next);
  };

  const selectMonth = () => {
    const n = new Set(selected);
    for (const c of cells) if (c && c.iso >= todayISO) n.add(c.iso);
    setSelected(n);
  };
  const clearSelection = () => { setSelected(new Set()); setRangeFrom(""); setRangeTo(""); };
  const submit = async () => {
    if (selected.size === 0) return;
    setBusy(true);
    try {
      const r = await fetch("/api/host/calendar", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId, dates: Array.from(selected), price, isBlocked, requiresApproval, commissionOnly, note: note || null }),
      });
      const d = await r.json();
      if (!d.ok) { alert(d.error ?? "خطا"); return; }
      await load();
      setSelected(new Set());
      setRangeFrom("");
      setRangeTo("");
    } finally { setBusy(false); }
  };

  const clearOverride = async (iso: string) => {
    if (!confirm("قیمت این روز به قیمت پیش‌فرض برگردد؟")) return;
    setBusy(true);
    try {
      await fetch(`/api/host/calendar?propertyId=${propertyId}&date=${iso}`, { method: "DELETE" });
      await load();
    } finally { setBusy(false); }
  };

  const prev = () => { if (viewM === 1) { setViewY(viewY - 1); setViewM(12); } else setViewM(viewM - 1); };
  const next = () => { if (viewM === 12) { setViewY(viewY + 1); setViewM(1); } else setViewM(viewM + 1); };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
        <div className="mb-1 text-xs text-base-content/60">{title}</div>
        <div className="mb-3 flex items-center justify-between">
          <button onClick={next} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-base-200">‹</button>
          <div className="flex items-center gap-3 text-sm font-bold text-base-content">
            <SelectInput value={viewM} onChange={(e) => setViewM(Number(e.target.value))} className="w-auto shrink-0 border-0 bg-transparent outline-none">
              {JALALI_MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </SelectInput>
            <TextInput type="number" value={viewY} onChange={(e) => setViewY(Number(e.target.value) || viewY)} className="w-20 border-0 bg-transparent text-center outline-none font-num" />
          </div>
          <button onClick={prev} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-base-200">›</button>
        </div>

        <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-base-content/65">
          {JALALI_WEEKDAYS_SHORT.map((w) => <div key={w}>{w}</div>)}
        </div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-base-200/60 p-2">
          <div className="flex rounded-lg border border-base-300 bg-base-100 p-0.5 text-[10px] font-bold">
            <button type="button" onClick={() => setSelectionMode("single")} className={`rounded-md px-3 py-1.5 ${selectionMode === "single" ? "bg-neutral text-white" : "text-base-content/70"}`}>انتخاب تکی</button>
            <button type="button" onClick={() => setSelectionMode("range")} className={`rounded-md px-3 py-1.5 ${selectionMode === "range" ? "bg-success text-white" : "text-base-content/70"}`}>انتخاب بازه</button>
          </div>
          {selectionMode === "range" ? <span className="text-[10px] text-base-content/60">{rangeFrom && !rangeTo ? "تاریخ پایان را در تقویم انتخاب کنید" : rangeFrom && rangeTo ? `${rangeFrom} تا ${rangeTo}` : "تاریخ شروع را در تقویم انتخاب کنید"}</span> : null}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((c, i) => {
            if (!c) return <div key={i} className="h-16"></div>;
            const ov = overrides[c.iso];
            const isSelected = selected.has(c.iso);
            const isRangeStart = rangeFrom === c.iso;
            const isRangeEnd = rangeTo === c.iso;
            const isInRange = Boolean(rangeFrom && rangeTo && c.iso > rangeFrom && c.iso < rangeTo);
            const isPast = c.iso < todayISO;
            return (
              <button
                key={i}
                onClick={() => selectionMode === "range" ? selectRangeCell(c.iso) : toggleCell(c.iso)}
                disabled={isPast}
                className={[
                  "relative h-16 rounded-xl border p-1.5 text-right transition",
                  isPast ? "cursor-not-allowed border-base-300 bg-base-200/60 text-base-content/60"
                    : ov?.isBlocked ? "border-error/30 bg-error/10 text-error"
                    : ov?.requiresApproval ? "border-info/30 bg-info/10 text-info"
                    : ov?.commissionOnly ? "border-info/30 bg-info/10 text-info"
                    : ov ? "border-warning/30 bg-warning/10 text-warning"
                    : "border-base-300 bg-base-100 text-base-content hover:border-success/30",
                  isSelected ? "ring-2 ring-success/40" : "",
                  isInRange ? "bg-success/10" : "",
                  isRangeStart || isRangeEnd ? "border-success/50 bg-success/15" : "",
                ].join(" ")}
              >
                <div className="text-[11px] font-bold font-num">{toFa(c.jd)}</div>
                {ov ? (
                  ov.isBlocked ? (
                    <div className="mt-1 text-[8px] font-bold text-error">بلاک</div>
                  ) : (
                    <div className="mt-1 text-[8px] font-bold text-warning font-num line-clamp-1">{formatPrice(ov.price).replace(" تومان", "")}{ov.requiresApproval ? " • تأیید" : ov.commissionOnly ? " • کمیسیون" : ""}</div>
                  )
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-base-300 pt-3 text-[11px] text-base-content/60">
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-base-100 ring-1 ring-base-300"></span> پیش‌فرض</span>
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-warning/10 ring-1 ring-warning/40"></span> قیمت ویژه</span>
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-error/10 ring-1 ring-error/40"></span> بلاک شده</span>
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-info/10 ring-1 ring-info/40"></span> نیازمند تأیید</span>
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-info/10 ring-1 ring-info/40"></span> فقط کمیسیون آنلاین</span>
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded ring-2 ring-success/40"></span> انتخاب شده</span>
        </div>
      </div>

      <div className="space-y-3">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <div className="text-xs font-bold text-base-content/60">قیمت پیش‌فرض هر شب</div>
          <div className="mt-1 text-lg font-extrabold text-success font-num">{formatPrice(defaultPrice)}</div>
        </div>

        <div className="rounded-2xl border border-success/30 bg-success/10 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-sm font-bold text-success">اعمال روی {toFa(selected.size)} روز</div>
            <div className="flex gap-1">
              <button onClick={selectMonth} className="rounded-md border border-success/30 px-2 py-0.5 text-[10px] font-bold text-success">همه ماه</button>
              <button onClick={clearSelection} className="rounded-md border border-base-300 bg-base-100 px-2 py-0.5 text-[10px] font-bold text-base-content/70">پاک</button>
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-base-content">قیمت هر شب (تومان)</span>
            <CurrencyInput value={price} onValueChange={setPrice} className="w-full font-num" />
          </label>

          <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs">
            <input type="checkbox" checked={isBlocked} onChange={(e) => setIsBlocked(e.target.checked)} className="checkbox checkbox-primary" />
            بلاک این تاریخ‌ها (قابل رزرو نباشد)
          </label>

          <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs">
            <input type="checkbox" checked={requiresApproval} onChange={(e) => setRequiresApproval(e.target.checked)} className="checkbox checkbox-primary" />
            تأیید صاحب اقامتگاه برای رزرو الزامی است
          </label>

          <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs">
            <input type="checkbox" checked={commissionOnly} onChange={(e) => setCommissionOnly(e.target.checked)} className="checkbox checkbox-primary" />
            فقط کمیسیون سایت آنلاین پرداخت شود
          </label>

          <label className="mt-2 block">
            <span className="mb-1 block text-[11px] font-bold text-base-content">یادداشت</span>
            <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثلاً: عید نوروز" className="w-full" />
          </label>

          <button onClick={submit} disabled={busy || selected.size === 0} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-success to-secondary py-2.5 text-sm font-bold text-white shadow-sm disabled:opacity-40">
            {busy ? <Spinner size={14} /> : null}
            ذخیره تغییرات
          </button>
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <div className="mb-2 text-xs font-bold text-base-content/60">تغییرات ثبت‌شده در این ماه</div>
          <div className="max-h-64 space-y-1 overflow-y-auto">
            {Object.values(overrides).length === 0 ? (
              <div className="text-center text-[11px] text-base-content/65">هیچ قیمت ویژه‌ای ثبت نشده</div>
            ) : Object.values(overrides).map((o) => (
              <div key={o.id} className="flex items-center justify-between rounded-lg border border-base-300 p-2 text-[11px]">
                <div>
                  <div className="font-bold text-base-content font-num">{o.date}</div>
                  {o.note ? <div className="text-[10px] text-base-content/60">{o.note}</div> : null}
                </div>
                <div className="flex items-center gap-2">
                  {o.isBlocked ? <span className="rounded-md bg-error/10 px-2 py-0.5 font-bold text-error">بلاک</span>
                    : <span className="font-bold text-success font-num">{formatPrice(o.price)}{o.requiresApproval ? " • تأیید میزبان" : o.commissionOnly ? " • فقط کمیسیون" : ""}</span>}
                  <button onClick={() => clearOverride(o.date)} className="btn btn-ghost btn-square btn-xs text-error" title="حذف" aria-label="حذف قیمت ویژه"><Icon name="CloseSquare" size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
