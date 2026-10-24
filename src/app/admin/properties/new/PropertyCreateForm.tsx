"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MediaUploadField } from "@/components/MediaUploadField";
import { RichTextEditor } from "@/components/RichTextEditor";

type Category = { id: number; name: string; dealType: string };
type CityOption = { id: number; name: string; provinceName: string };
type Agency = { id: number; name: string; ownerId: number | null };
type UserOption = { id: number; name: string; phone: string };

type FormState = {
  categoryId: number;
  cityId: number;
  agencyId: string;
  userId: string;
  title: string;
  description: string;
  address: string;
  area: string;
  rooms: string;
  price: string;
  rentPrice: string;
  mortgagePrice: string;
  dailyPrice: string;
  maxGuests: string;
  maxCars: string;
  askGuestCount: boolean;
  askCarCount: boolean;
  status: "pending" | "published" | "draft";
  coverImage: string;
  images: string[];
  floorPlanUrl: string;
};

export default function PropertyCreateForm({ categories, cities, agencies, owners }: { categories: Category[]; cities: CityOption[]; agencies: Agency[]; owners: UserOption[] }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>({
    categoryId: categories[0]?.id ?? 0,
    cityId: cities[0]?.id ?? 0,
    agencyId: "",
    userId: "",
    title: "",
    description: "",
    address: "",
    area: "",
    rooms: "",
    price: "",
    rentPrice: "",
    mortgagePrice: "",
    dailyPrice: "",
    maxGuests: "",
    maxCars: "",
    askGuestCount: true,
    askCarCount: false,
    status: "pending",
    coverImage: "",
    images: [],
    floorPlanUrl: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dealType = categories.find((category) => category.id === form.categoryId)?.dealType;
  const selectedAgency = agencies.find((agency) => agency.id === Number(form.agencyId));

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          agencyId: form.agencyId ? Number(form.agencyId) : null,
          userId: form.userId ? Number(form.userId) : null,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        setError(result.error ?? "ثبت آگهی انجام نشد.");
        return;
      }
      router.push("/admin/properties");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 md:grid-cols-2">
        <label className="text-sm font-semibold text-slate-700 md:col-span-2">
          عنوان آگهی *
          <input required minLength={6} maxLength={240} value={form.title} onChange={(event) => update("title", event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-emerald-500" />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          دسته‌بندی *
          <select required value={form.categoryId} onChange={(event) => update("categoryId", Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal">
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">
          شهر *
          <select required value={form.cityId} onChange={(event) => update("cityId", Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal">
            {cities.map((city) => <option key={city.id} value={city.id}>{city.name}، {city.provinceName}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">
          آژانس
          <select value={form.agencyId} onChange={(event) => {
            const nextAgencyId = event.target.value;
            update("agencyId", nextAgencyId);
            const nextAgency = agencies.find((agency) => agency.id === Number(nextAgencyId));
            if (nextAgency?.ownerId) update("userId", String(nextAgency.ownerId));
          }} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal">
            <option value="">بدون آژانس</option>
            {agencies.map((agency) => <option key={agency.id} value={agency.id}>{agency.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">
          حساب مالک
          <select required={!selectedAgency?.ownerId} value={form.userId} disabled={Boolean(selectedAgency?.ownerId)} onChange={(event) => update("userId", event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal">
            <option value="">انتخاب حساب مالک</option>
            {owners.map((owner) => <option key={owner.id} value={owner.id}>{owner.name} — {owner.phone}</option>)}
          </select>
          <span className="mt-1 block text-xs font-normal text-slate-500">اگر آژانس انتخاب‌شده حساب مالک داشته باشد، همان حساب به آگهی متصل می‌شود.</span>
        </label>
        <label className="text-sm font-semibold text-slate-700">
          وضعیت انتشار
          <select value={form.status} onChange={(event) => update("status", event.target.value as FormState["status"])} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal">
            <option value="pending">در انتظار بررسی</option>
            <option value="published">منتشر شود</option>
            <option value="draft">پیش‌نویس</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700 md:col-span-2">
          نشانی ملک
          <input maxLength={2000} value={form.address} onChange={(event) => update("address", event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
        </label>
      </section>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-900">مشخصات و قیمت</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <NumberField label="متراژ (متر)" value={form.area} onChange={(value) => update("area", value)} />
          <NumberField label="تعداد اتاق" value={form.rooms} onChange={(value) => update("rooms", value)} />
          {(dealType === "sale" || dealType === "preSale") && <NumberField label="قیمت فروش (تومان)" value={form.price} onChange={(value) => update("price", value)} />}
          {dealType === "rent" && <NumberField label="اجاره ماهانه (تومان)" value={form.rentPrice} onChange={(value) => update("rentPrice", value)} />}
          {(dealType === "rent" || dealType === "mortgage") && <NumberField label="مبلغ رهن (تومان)" value={form.mortgagePrice} onChange={(value) => update("mortgagePrice", value)} />}
          {dealType === "daily" && <NumberField label="قیمت هر شب (تومان)" value={form.dailyPrice} onChange={(value) => update("dailyPrice", value)} />}
          {dealType === "daily" && <NumberField label="حداکثر مهمان" value={form.maxGuests} onChange={(value) => update("maxGuests", value)} />}
          {dealType === "daily" && <NumberField label="حداکثر خودرو" value={form.maxCars} onChange={(value) => update("maxCars", value)} />}
        </div>
        {dealType === "daily" && <div className="flex flex-wrap gap-5 text-sm text-slate-700">
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.askGuestCount} onChange={(event) => update("askGuestCount", event.target.checked)} />دریافت تعداد مهمان در فرم رزرو</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.askCarCount} onChange={(event) => update("askCarCount", event.target.checked)} />دریافت تعداد خودرو در فرم رزرو</label>
        </div>}
      </section>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-900">توضیحات</h2>
        <RichTextEditor value={form.description} onChange={(value) => update("description", value)} purpose="property" label="توضیحات کامل آگهی" />
      </section>

      <section className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 lg:grid-cols-2">
        <MediaUploadField label="تصویر اصلی آگهی" purpose="property" value={form.coverImage} onChange={(value) => update("coverImage", typeof value === "string" ? value : "")} hint="تصویر شاخصی که در کارت آگهی نمایش داده می‌شود." />
        <MediaUploadField label="گالری تصاویر" purpose="property" value={form.images} onChange={(value) => update("images", Array.isArray(value) ? value : [])} multiple maxFiles={12} />
        <MediaUploadField label="پلان دوبعدی" purpose="property" value={form.floorPlanUrl} onChange={(value) => update("floorPlanUrl", typeof value === "string" ? value : "")} />
      </section>

      {!categories.length || !cities.length ? <div role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">برای ثبت آگهی، ابتدا دسته‌بندی و شهر را در پنل مدیریت تعریف کنید.</div> : null}
      {error && <div role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy || !categories.length || !cities.length} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">{busy ? "در حال ثبت آگهی…" : "ثبت آگهی"}</button>
        <button type="button" onClick={() => router.back()} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600">انصراف</button>
      </div>
    </form>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="text-sm font-semibold text-slate-700">
    {label}
    <input type="number" min={0} step={1} value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
  </label>;
}

