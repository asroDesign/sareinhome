"use client";

import { CalendarDays } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { SelectInput, TextInput } from "@/components/forms";
import {
  JALALI_MONTHS, JALALI_WEEKDAYS_SHORT,
  gregorianToJalali, jalaliMonthLength, jalaliToGregorian, jalaliToISODate,
} from "@/lib/jalali";
import { toFa } from "@/lib/format";

type Props = {
  value: string; // ISO YYYY-MM-DD
  onChange: (iso: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  className?: string;
};

/** Small single-date shamsi picker with a beautiful popover. */
export function JalaliDatePicker({ value, onChange, placeholder = "تاریخ", min, max, className = "" }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const jToday = useMemo(() => gregorianToJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()), []);
  const jSelected = useMemo(() => {
    if (!value) return null;
    const [y, m, d] = value.split("-").map(Number);
    if (!y || !m || !d) return null;
    return gregorianToJalali(y, m, d);
  }, [value]);
  const [viewY, setViewY] = useState<number>(jSelected?.jy ?? jToday.jy);
  const [viewM, setViewM] = useState<number>(jSelected?.jm ?? jToday.jm);



  const label = jSelected
    ? `${toFa(jSelected.jd)} ${JALALI_MONTHS[jSelected.jm - 1]} ${toFa(jSelected.jy)}`
    : placeholder;

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
        onClick={() => { if (!open && jSelected) { setViewY(jSelected.jy); setViewM(jSelected.jm); } setOpen(!open); }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-base-300 bg-base-100 px-3 py-2.5 text-sm ${jSelected ? "text-base-content" : "text-base-content/50"} hover:border-primary/50`}
      >
        <span className="flex items-center gap-2"><CalendarDays size={18} aria-hidden="true" />{label}</span>
        <svg className="h-4 w-4 text-base-content/50" viewBox="0 0 20 20" fill="currentColor"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" /></svg>
      </button>
      {open ? (
        <div role="dialog" aria-label="انتخاب تاریخ شمسی" onKeyDown={e => { if (e.key === "Escape") setOpen(false); }} className="absolute z-50 mt-2 w-[min(20rem,calc(100vw-3rem))] rounded-2xl border border-base-300 bg-base-100 p-3 shadow-2xl">
          <MonthGrid
            viewY={viewY} viewM={viewM} onNav={(y, m) => { setViewY(y); setViewM(m); }}
            selectedISO={value} minISO={min} maxISO={max}
            onPick={(iso) => { onChange(iso); setOpen(false); }}
          />
        </div>
      ) : null}
    </div>
  );
}

/** Date-range picker with two calendars (or one). */
export function JalaliRangePicker({
  from, to, onChange, className = "",
}: {
  from: string; to: string; onChange: (from: string, to: string) => void; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const jFrom = from ? isoToJ(from) : null;
  const jTo = to ? isoToJ(to) : null;

  const today = useMemo(() => gregorianToJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()), []);
  const [viewY, setViewY] = useState<number>(jFrom?.jy ?? today.jy);
  const [viewM, setViewM] = useState<number>(jFrom?.jm ?? today.jm);

  const label = jFrom && jTo
    ? `${toFa(jFrom.jd)} ${JALALI_MONTHS[jFrom.jm - 1]} — ${toFa(jTo.jd)} ${JALALI_MONTHS[jTo.jm - 1]}`
    : jFrom
      ? `از ${toFa(jFrom.jd)} ${JALALI_MONTHS[jFrom.jm - 1]}`
      : "بازه تاریخ";

  const pick = (iso: string) => {
    if (!from || (from && to)) {
      onChange(iso, "");
    } else {
      if (iso < from) onChange(iso, from);
      else onChange(from, iso);
      setOpen(false);
    }
  };

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
        onClick={() => { if (!open && jFrom) { setViewY(jFrom.jy); setViewM(jFrom.jm); } setOpen(!open); }}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-base-300 bg-base-100 px-3 py-2.5 text-sm text-base-content/80 hover:border-primary/50"
      >
        <span className="flex items-center gap-2"><CalendarDays size={18} aria-hidden="true" />{label}</span>
      </button>
      {open ? (
        <div role="dialog" aria-label="انتخاب تاریخ شمسی" onKeyDown={e => { if (e.key === "Escape") setOpen(false); }} className="absolute z-50 mt-2 w-[min(20rem,calc(100vw-3rem))] rounded-2xl border border-base-300 bg-base-100 p-3 shadow-2xl">
          <MonthGrid
            viewY={viewY} viewM={viewM} onNav={(y, m) => { setViewY(y); setViewM(m); }}
            selectedISO={from} rangeFromISO={from} rangeToISO={to}
            onPick={pick}
          />
          <div className="mt-2 flex items-center justify-between text-[11px] text-base-content/55">
            <span>{from ? `از: ${jFmt(from)}` : "ورود را انتخاب کنید"}</span>
            <span>{to ? `تا: ${jFmt(to)}` : "خروج را انتخاب کنید"}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function isoToJ(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return gregorianToJalali(y, m, d);
}
function jFmt(iso: string) {
  const j = isoToJ(iso);
  return `${toFa(j.jd)} ${JALALI_MONTHS[j.jm - 1]}`;
}

function MonthGrid({
  viewY, viewM, onNav, onPick, selectedISO, minISO, maxISO, rangeFromISO, rangeToISO,
}: {
  viewY: number; viewM: number;
  onNav: (y: number, m: number) => void;
  onPick: (iso: string) => void;
  selectedISO?: string; minISO?: string; maxISO?: string;
  rangeFromISO?: string; rangeToISO?: string;
}) {
  const daysInMonth = jalaliMonthLength(viewY, viewM);
  // Find first day of month's weekday (Saturday = 0 in Iran)
  const firstG = jalaliToGregorian(viewY, viewM, 1);
  const firstJsDate = new Date(firstG.gy, firstG.gm - 1, firstG.gd);
  const jsDay = firstJsDate.getDay(); // 0=Sun ... 6=Sat
  // Shift so Saturday=0
  const firstColumn = (jsDay + 1) % 7;

  const cells: Array<{ jd: number; iso: string } | null> = [];
  for (let i = 0; i < firstColumn; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ jd: d, iso: jalaliToISODate(viewY, viewM, d) });
  }

  const prev = () => {
    if (viewM === 1) onNav(viewY - 1, 12);
    else onNav(viewY, viewM - 1);
  };
  const next = () => {
    if (viewM === 12) onNav(viewY + 1, 1);
    else onNav(viewY, viewM + 1);
  };
  const goToday = () => {
    const t = gregorianToJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate());
    onNav(t.jy, t.jm);
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="ماه بعد" onClick={next} className="grid h-7 w-7 place-items-center rounded-lg text-base-content/55 hover:bg-base-200">‹</button>
        <div className="flex items-center gap-2 text-sm font-bold text-base-content">
          <SelectInput aria-label="ماه شمسی" size="xs" value={viewM} onChange={(e) => onNav(viewY, Number(e.target.value))} className="w-auto border-0 bg-transparent">
            {JALALI_MONTHS.map((m, i) => (
              <option key={i} value={i + 1}>{m}</option>
            ))}
          </SelectInput>
          <TextInput
            type="number" aria-label="سال شمسی" size="xs" min={1200} max={1600}
            value={viewY}
            onChange={(e) => onNav(Math.min(1600, Math.max(1200, Number(e.target.value) || viewY)), viewM)}
            className="w-16 border-0 bg-transparent text-center font-num"
          />
        </div>
        <button type="button" aria-label="ماه قبل" onClick={prev} className="grid h-7 w-7 place-items-center rounded-lg text-base-content/55 hover:bg-base-200">›</button>
      </div>

      {/* Weekday header */}
      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-base-content/50">
        {JALALI_WEEKDAYS_SHORT.map((w) => <div key={w}>{w}</div>)}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((c, i) => {
          if (!c) return <div key={i} className="h-8"></div>;
          const disabled = (minISO && c.iso < minISO) || (maxISO && c.iso > maxISO);
          const isSelected = selectedISO === c.iso;
          const isRangeStart = rangeFromISO === c.iso;
          const isRangeEnd = rangeToISO === c.iso;
          const isInRange = rangeFromISO && rangeToISO && c.iso > rangeFromISO && c.iso < rangeToISO;
          const t = new Date();
          const todayIso = `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
          const isToday = c.iso === todayIso;

          return (
            <button
              key={i}
              type="button"
              disabled={!!disabled}
              aria-label={`${toFa(c.jd)} ${JALALI_MONTHS[viewM - 1]} ${toFa(viewY)}`}
              aria-pressed={isSelected || isRangeStart || isRangeEnd}
              onClick={() => onPick(c.iso)}
              className={[
                "h-10 rounded-xl text-center text-xs font-num transition",
                disabled ? "cursor-not-allowed text-base-content/35" : "hover:bg-success/10",
                isSelected || isRangeStart || isRangeEnd
                  ? "bg-primary font-bold text-primary-content hover:bg-primary/90"
                  : isInRange
                    ? "bg-success/15 text-success"
                    : isToday
                      ? "ring-1 ring-success text-success"
                      : "text-base-content/80",
              ].join(" ")}
            >
              {toFa(c.jd)}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex justify-center">
        <button type="button" onClick={goToday} className="rounded-full bg-base-200 px-3 py-1 text-[11px] font-bold text-base-content/60 hover:bg-base-300">امروز</button>
      </div>
    </div>
  );
}
