"use client";

import Link from "next/link";
import { useState } from "react";
import { DEAL_LABELS } from "@/lib/constants";
import { parseAmount, toFa } from "@/lib/format";
import { CurrencyInput } from "@/components/CurrencyInput";
import { Icon } from "@/components/Icon";
import { SelectInput, TextInput } from "@/components/forms";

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
    <form className="space-y-4 rounded-2xl border border-base-300 bg-base-100 p-5">
      {/* ─── Basic filters ─── */}
      <div>
        <label className="mb-2 flex items-center gap-1 text-xs font-bold text-base-content"><Icon name="SearchNormal1" size={14} /> جستجو</label>
        <TextInput
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="کلمه کلیدی، آدرس، منطقه..."
        className="w-full outline-none" />
      </div>
      <div>
        <label className="mb-2 block text-xs font-bold text-base-content">نوع معامله</label>
        <SelectInput name="deal" defaultValue={sp.deal ?? ""} className="w-full outline-none">
          <option value="">همه</option>
          {Object.entries(DEAL_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </SelectInput>
      </div>
      <div>
        <label className="mb-2 block text-xs font-bold text-base-content">نوع ملک</label>
        <SelectInput name="categorySlug" defaultValue={sp.categorySlug ?? ""} className="w-full outline-none">
          <option value="">همه</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </SelectInput>
      </div>
      <div>
        <label className="mb-2 block text-xs font-bold text-base-content">شهر</label>
        <SelectInput name="citySlug" defaultValue={sp.citySlug ?? ""} className="w-full outline-none">
          <option value="">همه شهرها</option>
          {cities.map((c) => (
            <option key={c.id} value={c.slug}>{c.name} ({c.provinceName})</option>
          ))}
        </SelectInput>
      </div>

      {/* ─── Advanced filters (collapsible) ─── */}
      <div className="border-t border-base-300 pt-3">
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex w-full items-center justify-between rounded-lg bg-base-200/60 px-3 py-2 text-xs font-bold text-base-content transition hover:bg-base-200"
        >
          <span className="flex items-center gap-1">
            <Icon name="Setting2" size={14} /> جستجوی پیشرفته
            {hasAdvanced ? <span className="rounded-full bg-success px-1.5 py-0.5 text-[9px] font-bold text-white">فعال</span> : null}
          </span>
          <span className={`transition-transform ${showAdvanced ? "rotate-180" : ""}`}>▼</span>
        </button>

        {showAdvanced ? (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-base-content">حداقل قیمت</label>
                <CurrencyInput name="minPrice" value={minPrice} onValueChange={setMinPrice} placeholder="تومان" className="w-full font-num" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-base-content">حداکثر قیمت</label>
                <CurrencyInput name="maxPrice" value={maxPrice} onValueChange={setMaxPrice} placeholder="تومان" className="w-full font-num" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-base-content">حداقل متراژ</label>
                <TextInput name="minArea" defaultValue={sp.minArea ?? ""} className="w-full font-num" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-base-content">حداکثر متراژ</label>
                <TextInput name="maxArea" defaultValue={sp.maxArea ?? ""} className="w-full font-num" />
              </div>
            </div>
            <div>
              <label className="mb-2 block text-[11px] font-bold text-base-content">حداقل تعداد خواب</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4].map((r) => (
                  <label key={r} className="flex-1">
                    <input type="radio" name="rooms" value={r} defaultChecked={String(sp.rooms) === String(r)} className="peer sr-only" />
                    <div className="cursor-pointer rounded-lg border border-base-300 py-2 text-center text-xs peer-checked:border-success/50 peer-checked:bg-success/10 peer-checked:font-bold peer-checked:text-success">
                      {toFa(r)}+
                    </div>
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-base-content">
                <input type="checkbox" name="featuredOnly" value="1" defaultChecked={sp.featuredOnly === "1"} className="checkbox checkbox-primary" />
                <Icon name="Star1" size={14} /> فقط آگهی‌های ویژه
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-base-content">
                <input type="checkbox" name="verifiedOnly" value="1" defaultChecked={sp.verifiedOnly === "1"} className="checkbox checkbox-primary" />
                <Icon name="TickCircle" size={14} /> فقط تایید شده‌ها
              </label>
            </div>
          </div>
        ) : null}
      </div>

      <div className="flex gap-2 border-t border-base-300 pt-3">
        <button className="flex-1 rounded-lg bg-gradient-to-l from-success to-secondary py-2.5 text-sm font-bold text-white shadow-sm hover:shadow-md">
          <Icon name="SearchNormal1" size={15} /> اعمال فیلتر
        </button>
        <Link href="/properties" className="rounded-lg border border-base-300 px-3 py-2.5 text-sm font-semibold text-base-content/70 hover:bg-base-200/60">
          پاک‌سازی
        </Link>
      </div>
    </form>
  );
}
