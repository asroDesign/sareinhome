"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { slugify } from "@/lib/format";

type CityOption = { id: number; name: string; provinceName: string };
type OwnerOption = { id: number; name: string; phone: string };
type AgencyFormValue = { id: number; name: string; slug: string; cityId: number; phone: string | null; address: string | null; about: string | null; ownerId: number | null };

export default function AgencyCreateForm({ cities, owners, initialAgency }: { cities: CityOption[]; owners: OwnerOption[]; initialAgency?: AgencyFormValue }) {
  const router = useRouter();
  const [name, setName] = useState(initialAgency?.name ?? "");
  const [slug, setSlug] = useState(initialAgency?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(initialAgency));
  const [cityId, setCityId] = useState(initialAgency?.cityId ? String(initialAgency.cityId) : "");
  const [phone, setPhone] = useState(initialAgency?.phone ?? "");
  const [address, setAddress] = useState(initialAgency?.address ?? "");
  const [about, setAbout] = useState(initialAgency?.about ?? "");
  const [ownerId, setOwnerId] = useState(initialAgency?.ownerId ? String(initialAgency.ownerId) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const city = cities.find((item) => item.id === Number(cityId));
    try {
      const response = await fetch(initialAgency ? `/api/admin/agencies/${initialAgency.id}` : "/api/admin/agencies", {
        method: initialAgency ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim(),
          phone: phone.trim(),
          cityId: city?.id ?? null,
          address: address.trim(),
          about: about.trim(),
          ownerId: ownerId ? Number(ownerId) : null,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        setError(result.error ?? "ثبت آژانس انجام نشد.");
        return;
      }
      router.push("/admin/agencies");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block text-sm font-semibold text-slate-700">
          نام آژانس *
          <input required maxLength={200} value={name} onChange={(event) => {
            const nextName = event.target.value;
            setName(nextName);
            if (!slugEdited) setSlug(slugify(nextName));
          }} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-emerald-500" />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          نشانی صفحه *
          <input required maxLength={160} value={slug} onChange={(event) => {
            setSlugEdited(true);
            setSlug(slugify(event.target.value));
          }} dir="ltr" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-left font-mono text-sm font-normal outline-none focus:border-emerald-500" />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          شهر *
          <select required value={cityId} onChange={(event) => setCityId(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal">
            <option value="">انتخاب شهر</option>
            {cities.map((city) => <option key={city.id} value={city.id}>{city.name}، {city.provinceName}</option>)}
          </select>
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          تلفن تماس
          <input value={phone} maxLength={32} onChange={(event) => setPhone(event.target.value)} inputMode="tel" dir="ltr" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-left font-normal" />
        </label>
        <label className="block text-sm font-semibold text-slate-700 md:col-span-2">
          نشانی دفتر
          <input value={address} maxLength={1000} onChange={(event) => setAddress(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
        </label>
        <label className="block text-sm font-semibold text-slate-700 md:col-span-2">
          معرفی آژانس
          <textarea value={about} maxLength={10000} rows={4} onChange={(event) => setAbout(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal leading-7" />
        </label>
        <label className="block text-sm font-semibold text-slate-700 md:col-span-2">
          حساب کاربری مدیر آژانس
          <select value={ownerId} onChange={(event) => setOwnerId(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal">
            <option value="">فعلاً بدون اتصال به حساب</option>
            {owners.map((owner) => <option key={owner.id} value={owner.id}>{owner.name} — {owner.phone}</option>)}
          </select>
          <span className="mt-1 block text-xs font-normal text-slate-500">فقط حساب‌های دارای نقش آژانس نمایش داده می‌شوند.</span>
        </label>
      </div>

      {error && <div role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <button type="submit" disabled={busy || cities.length === 0} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">{busy ? (initialAgency ? "در حال ذخیره…" : "در حال ثبت…") : (initialAgency ? "ذخیره تغییرات" : "ثبت آژانس")}</button>
        <button type="button" onClick={() => router.back()} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600">انصراف</button>
      </div>
    </form>
  );
}

