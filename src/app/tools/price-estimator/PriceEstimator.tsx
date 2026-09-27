"use client";

import { useMemo, useState } from "react";
import { formatPrice, toFa } from "@/lib/format";

type NeighborhoodOption = { id: number; name: string; avgPrice: number };

export default function PriceEstimator({ options }: { options: NeighborhoodOption[] }) {
  const [neighborhoodId, setNeighborhoodId] = useState<number>(options[0]?.id ?? 0);
  const [area, setArea] = useState(100);
  const [rooms, setRooms] = useState(2);
  const [age, setAge] = useState(5);
  const [floor, setFloor] = useState(3);
  const [hasElevator, setHasElevator] = useState(true);
  const [hasParking, setHasParking] = useState(true);
  const [hasStorage, setHasStorage] = useState(true);
  const [documentType, setDocumentType] = useState("تک برگ");
  const [direction, setDirection] = useState("جنوبی");

  const estimate = useMemo(() => {
    const base = options.find((o) => o.id === neighborhoodId)?.avgPrice ?? 50_000_000;
    let coeff = 1;
    coeff *= 1 - Math.min(age, 30) * 0.015; // -1.5% هر سال
    coeff *= 1 + Math.min(floor, 10) * 0.01; // +1% هر طبقه
    coeff *= hasElevator ? 1.05 : 0.95;
    coeff *= hasParking ? 1.06 : 0.94;
    coeff *= hasStorage ? 1.03 : 0.97;
    coeff *= documentType === "تک برگ" ? 1.05 : documentType === "قولنامه‌ای" ? 0.9 : 1;
    coeff *= direction === "جنوبی" ? 1.04 : direction === "دو نبش" ? 1.06 : 1;
    coeff *= rooms >= 3 ? 1.03 : 1;
    const perMeter = Math.round(base * coeff);
    return { perMeter, total: perMeter * area };
  }, [neighborhoodId, area, rooms, age, floor, hasElevator, hasParking, hasStorage, documentType, direction, options]);

  return (
    <div className="mt-6 grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-[1fr_320px]">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="محله">
          <select value={neighborhoodId} onChange={(e) => setNeighborhoodId(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            {options.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </Field>
        <Field label={`متراژ (${toFa(area)} متر)`}>
          <input type="range" min={30} max={500} value={area} onChange={(e) => setArea(Number(e.target.value))} className="w-full accent-emerald-600" />
        </Field>
        <Field label={`تعداد خواب (${toFa(rooms)})`}>
          <input type="range" min={0} max={6} value={rooms} onChange={(e) => setRooms(Number(e.target.value))} className="w-full accent-emerald-600" />
        </Field>
        <Field label={`سن بنا (${toFa(age)} سال)`}>
          <input type="range" min={0} max={40} value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full accent-emerald-600" />
        </Field>
        <Field label={`طبقه (${toFa(floor)})`}>
          <input type="range" min={0} max={20} value={floor} onChange={(e) => setFloor(Number(e.target.value))} className="w-full accent-emerald-600" />
        </Field>
        <Field label="نوع سند">
          <select value={documentType} onChange={(e) => setDocumentType(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            {["تک برگ", "شش دانگ", "قولنامه‌ای", "وکالتی"].map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </Field>
        <Field label="جهت">
          <select value={direction} onChange={(e) => setDirection(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            {["شمالی", "جنوبی", "شرقی", "غربی", "دو نبش"].map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </Field>

        <div className="col-span-full flex flex-wrap gap-3 text-xs">
          <Toggle label="آسانسور" v={hasElevator} setV={setHasElevator} />
          <Toggle label="پارکینگ" v={hasParking} setV={setHasParking} />
          <Toggle label="انباری" v={hasStorage} setV={setHasStorage} />
        </div>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-6 text-white">
        <div className="text-xs opacity-80">قیمت تخمینی هر متر</div>
        <div className="mt-1 text-lg font-bold font-num">{formatPrice(estimate.perMeter)}</div>
        <div className="mt-6 text-xs opacity-80">قیمت کل تخمینی</div>
        <div className="mt-1 text-2xl font-extrabold font-num">{formatPrice(estimate.total)}</div>
        <p className="mt-4 text-[11px] leading-6 opacity-80">
          این قیمت تخمینی و بر پایه ضرایب منطقه است. برای قیمت‌گذاری دقیق، با کارشناسان املاک‌یاب تماس بگیرید.
        </p>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold text-slate-700">{label}</span>
      {children}
    </label>
  );
}

function Toggle({ label, v, setV }: { label: string; v: boolean; setV: (b: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => setV(!v)}
      className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
        v ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500 hover:bg-slate-50"
      }`}
    >
      {v ? "✓ " : ""}{label}
    </button>
  );
}
