"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { slugify } from "@/lib/format";
import { SelectField, TextField, TextareaField } from "@/components/forms";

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
        <TextField label="نام آژانس *" required maxLength={200} value={name} onChange={(event) => {
          const nextName = event.target.value;
          setName(nextName);
          if (!slugEdited) setSlug(slugify(nextName));
        }} />
        <TextField label="نشانی صفحه *" required maxLength={160} value={slug} onChange={(event) => {
          setSlugEdited(true);
          setSlug(slugify(event.target.value));
        }} dir="ltr" inputClassName="text-left font-mono" />
        <SelectField label="شهر *" required value={cityId} onChange={(event) => setCityId(event.target.value)}>
          <option value="">انتخاب شهر</option>
          {cities.map((city) => <option key={city.id} value={city.id}>{city.name}، {city.provinceName}</option>)}
        </SelectField>
        <TextField label="تلفن تماس" value={phone} maxLength={32} onChange={(event) => setPhone(event.target.value)} inputMode="tel" dir="ltr" inputClassName="text-left" />
        <TextField label="نشانی دفتر" className="md:col-span-2" value={address} maxLength={1000} onChange={(event) => setAddress(event.target.value)} />
        <TextareaField label="معرفی آژانس" className="md:col-span-2" value={about} maxLength={10000} rows={4} onChange={(event) => setAbout(event.target.value)} inputClassName="leading-7" />
        <SelectField label="حساب کاربری مدیر آژانس" className="md:col-span-2" hint="فقط حساب‌های دارای نقش آژانس نمایش داده می‌شوند." value={ownerId} onChange={(event) => setOwnerId(event.target.value)}>
          <option value="">فعلاً بدون اتصال به حساب</option>
          {owners.map((owner) => <option key={owner.id} value={owner.id}>{owner.name} — {owner.phone}</option>)}
        </SelectField>
      </div>

      {error && <div role="alert" className="alert alert-error text-sm">{error}</div>}
      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <button type="submit" disabled={busy || cities.length === 0} className="btn btn-primary">{busy ? (initialAgency ? "در حال ذخیره…" : "در حال ثبت…") : (initialAgency ? "ذخیره تغییرات" : "ثبت آژانس")}</button>
        <button type="button" onClick={() => router.back()} className="btn btn-outline">انصراف</button>
      </div>
    </form>
  );
}

