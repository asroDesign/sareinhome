"use client";

import Link from "next/link";
import { useState } from "react";
import { DEAL_LABELS } from "@/lib/constants";
import { parseAmount, toFa } from "@/lib/format";
import { CurrencyInput } from "@/components/CurrencyInput";
import { Icon } from "@/components/Icon";

type Opt = { id: number; name: string; slug: string };
type CityOpt = Opt & { provinceName: string };
type SP = Record<string, string | undefined>;

export default function FilterPanel({
  sp, categories, cities,
}: { sp: SP; categories: Opt[]; cities: CityOpt[] }) {
  // Advanced filters expand if any of them have values.
  const hasAdvanced = !!(sp.minPrice || sp.maxPrice || sp.minArea || sp.maxArea || sp.rooms || sp.featuredOnly || sp.verifiedOnly);
  const [showAdvanced, setShowAdvanced] = useState(hasAdvanced);
  const [minPrice, setMinPrice] = useState(() => parseAmount(sp.minPrice));
  const [maxPrice, setMaxPrice] = useState(() => parseAmount(sp.maxPrice));

  return (
    <form className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      {/* ─── Basic filters ─── */}
      <div>
        <label className="mb-2 flex items-center gap-1 text-xs font-bold text-slate-700"><Icon name="SearchNormal1" size={14} /> جستجو</label>
        <input
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="کلمه کلیدی، آدرس، منطقه..."
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
        />
      </div>
      <div>
        <label className="mb-2 block text-xs font-bold text-slate-700">نوع معامله</label>
        <select name="deal" defaultValue={sp.deal ?? ""} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500">
          <option value="">همه</option>
          {Object.entries(DEAL_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-2 block text-xs font-bold text-slate-700">نوع ملک</label>
        <select name="categorySlug" defaultValue={sp.categorySlug ?? ""} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500">
          <option value="">همه</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-2 block text-xs font-bold text-slate-700">شهر</label>
        <select name="citySlug" defaultValue={sp.citySlug ?? ""} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500">
          <option value="">همه شهرها</option>
          {cities.map((c) => (
            <option key={c.id} value={c.slug}>{c.name} ({c.provinceName})</option>
          ))}
        </select>
      </div>

      {/* ─── Advanced filters (collapsible) ─── */}
      <div className="border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex w-full items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
        >
          <span className="flex items-center gap-1">
            <Icon name="Setting2" size={14} /> جستجوی پیشرفته
            {hasAdvanced ? <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[9px] font-bold text-white">فعال</span> : null}
          </span>
          <span className={`transition-transform ${showAdvanced ? "rotate-180" : ""}`}>▼</span>
        </button>

        {showAdvanced ? (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">حداقل قیمت</label>
                <CurrencyInput name="minPrice" value={minPrice} onValueChange={setMinPrice} placeholder="تومان" className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs font-num" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">حداکثر قیمت</label>
                <CurrencyInput name="maxPrice" value={maxPrice} onValueChange={setMaxPrice} placeholder="تومان" className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs font-num" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">حداقل متراژ</label>
                <input name="minArea" defaultValue={sp.minArea ?? ""} className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs font-num" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">حداکثر متراژ</label>
                <input name="maxArea" defaultValue={sp.maxArea ?? ""} className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs font-num" />
              </div>
            </div>
            <div>
              <label className="mb-2 block text-[11px] font-bold text-slate-700">حداقل تعداد خواب</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4].map((r) => (
                  <label key={r} className="flex-1">
                    <input type="radio" name="rooms" value={r} defaultChecked={String(sp.rooms) === String(r)} className="peer sr-only" />
                    <div className="cursor-pointer rounded-lg border border-slate-200 py-2 text-center text-xs peer-checked:border-emerald-500 peer-checked:bg-emerald-50 peer-checked:font-bold peer-checked:text-emerald-700">
                      {toFa(r)}+
                    </div>
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" name="featuredOnly" value="1" defaultChecked={sp.featuredOnly === "1"} className="h-4 w-4 accent-emerald-600" />
                <Icon name="Star1" size={14} /> فقط آگهی‌های ویژه
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" name="verifiedOnly" value="1" defaultChecked={sp.verifiedOnly === "1"} className="h-4 w-4 accent-emerald-600" />
                <Icon name="TickCircle" size={14} /> فقط تایید شده‌ها
              </label>
            </div>
          </div>
        ) : null}
      </div>

      <div className="flex gap-2 border-t border-slate-100 pt-3">
        <button className="flex-1 rounded-lg bg-gradient-to-l from-emerald-600 to-teal-600 py-2.5 text-sm font-bold text-white shadow-sm hover:shadow-md">
          <Icon name="SearchNormal1" size={15} /> اعمال فیلتر
        </button>
        <Link href="/properties" className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">
          پاک‌سازی
        </Link>
      </div>
    </form>
  );
}
