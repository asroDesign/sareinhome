"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPrice, toFa } from "@/lib/format";
import { PurchaseModal } from "@/app/packages/PurchaseButton";
import { MediaUploadField } from "@/components/MediaUploadField";
import { RichTextEditor } from "@/components/RichTextEditor";
import { OfflineTinyMCEEditor } from "@/components/OfflineTinyMCEEditor";
import { aparatEmbedUrl } from "@/lib/rich-content";
import { propertyHref } from "@/lib/property-url";
import { CurrencyInput } from "@/components/CurrencyInput";
import { Icon, resolveIconName } from "@/components/Icon";
import { Field, SelectInput, TextInput } from "@/components/forms";
import { categoryProfile } from "@/lib/category-profile";
import { LocationPicker, type LatLng } from "@/components/map/LocationPicker";

type Opt = {
  id: number; name: string; slug: string; dealType: string;
  isPaid: boolean; requiresPackage: boolean; freeListingPrice: number;
};
type CityOpt = { id: number; name: string; slug: string; provinceName: string };
type PkgOpt = {
  id: number; name: string; price: number; durationDays: number;
  maxImages: number; maxVideos: number; allowVirtualTour: boolean; allowFeatured: boolean;
};
type AgencyOpt = { id: number; name: string; slug: string; subscriptionActive: boolean; subscriptionExpiresAt: Date | null; ownerId?: number | null };
type CurrentUser = { id: number; name: string; phone: string; role: string };
type AdminOwner = { id: number; name: string; phone: string };
type AdminPropertyStatus = "pending" | "published" | "draft" | "rejected" | "archived" | "expired";
type DynamicFeature = { id: number; key: string; label: string; groupName: string; icon: string | null };

export default function SubmitForm({
  currentUser, isAgencyOnly, ownedAgencies, categories, cities, packages, adminMode = false, adminOwners = [], editId, initialForm, initialListingBy, initialAgencyId, initialOwnerId, initialPackageId, initialStatus, adminSuccessHref, editorMode = "tiptap",
}: {
  currentUser: CurrentUser;
  isAgencyOnly: boolean;
  ownedAgencies: AgencyOpt[];
  categories: Opt[]; cities: CityOpt[]; packages: PkgOpt[];
  adminMode?: boolean;
  adminOwners?: AdminOwner[];
  editId?: number;
  initialForm?: Partial<Record<string, string | number | boolean | string[]>>;
  initialListingBy?: "personal" | "agency";
  initialAgencyId?: number | null;
  initialOwnerId?: number | null;
  initialPackageId?: number;
  initialStatus?: AdminPropertyStatus;
  adminSuccessHref?: string;
  editorMode?: "tiptap" | "offline";
}) {
  const router = useRouter();
  const initialAdminOwner = adminMode ? adminOwners[0] : undefined;
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<null | { id: number; slug: string; expiresAt?: string; suggestedPrice?: number | null }>(null);

  // Listing type: personal or agency (forced agency if agency-only user)
  const [listingBy, setListingBy] = useState<"personal" | "agency">(initialListingBy ?? (isAgencyOnly ? "agency" : "personal"));
  const [agencyId, setAgencyId] = useState<number>(initialAgencyId ?? ownedAgencies[0]?.id ?? 0);
  const [packageId, setPackageId] = useState<number>(initialPackageId ?? packages[0]?.id ?? 0);
  const [adminOwnerId, setAdminOwnerId] = useState<number>(initialOwnerId ?? initialAdminOwner?.id ?? currentUser.id);
  const [adminStatus, setAdminStatus] = useState<AdminPropertyStatus>(initialStatus ?? "pending");

  // Inline purchase modal state
  const [purchasePkg, setPurchasePkg] = useState<number | null>(null);
  const [aparatUrl, setAparatUrl] = useState("");
  const [mediaError, setMediaError] = useState("");

  const [form, setForm] = useState<Record<string, string | number | boolean | string[]>>(() => withDerivedPerMeter({
    categoryId: categories[0]?.id ?? 1,
    cityId: cities[0]?.id ?? 1,
    title: "", description: "", address: "", lat: "", lng: "",
    area: 100, landArea: 0, rooms: 2, bathrooms: 1, floor: 3, totalFloors: 5, yearBuilt: 1400,
    documentType: "تک برگ", direction: "جنوبی",
    price: 0, pricePerMeter: 0, rentPrice: 0, mortgagePrice: 0, dailyPrice: 0, bookingCommissionRate: 10,
    // Daily-rental capacity options
    maxGuests: 6, maxCars: 2, askGuestCount: true, askCarCount: false,
    features: [],
    coverImage: "", images: [], videos: [],
    virtualTourUrl: "", floorPlanUrl: "", threeDModelUrl: "", brochureUrl: "",
    ownerName: initialAdminOwner?.name ?? currentUser.name, ownerPhone: initialAdminOwner?.phone ?? currentUser.phone,
    ...initialForm,
  }));
  // Which price the user typed last decides which of the two is derived when the area changes.
  const [priceBasis, setPriceBasis] = useState<"total" | "meter">("total");

  const currentCategory = useMemo(
    () => categories.find((c) => c.id === Number(form.categoryId)),
    [categories, form.categoryId]
  );
  const currentPackage = useMemo(() => packages.find((p) => p.id === packageId), [packages, packageId]);
  const profile = useMemo(() => categoryProfile(currentCategory?.slug), [currentCategory]);

  // Load dynamic features for the selected category
  const [dynamicFeatures, setDynamicFeatures] = useState<Record<string, DynamicFeature[]>>({});
  useEffect(() => {
    const catId = Number(form.categoryId);
    if (!catId) return;
    let cancelled = false;
    (async () => {
      const r = await fetch(`/api/categories/${catId}/features`);
      const d = await r.json();
      if (!cancelled && d.ok) {
        const groups: Record<string, DynamicFeature[]> = d.groups ?? {};
        const allowed = new Set(Object.values(groups).flat().map((f) => f.key));
        setDynamicFeatures(groups);
        // Amenities chosen for another category do not apply here.
        setForm((f) => ({ ...f, features: ((f.features as string[]) ?? []).filter((key) => allowed.has(key)) }));
      }
    })();
    return () => { cancelled = true; };
  }, [form.categoryId]);

  const update = <K extends string>(k: K, v: unknown) => setForm((f) => ({ ...f, [k]: v as never }));

  // Optional map location. Empty strings in the form mean "no location".
  const geoValue = useMemo<LatLng | null>(
    () => (typeof form.lat === "number" && typeof form.lng === "number" ? { lat: form.lat, lng: form.lng } : null),
    [form.lat, form.lng]
  );
  const setGeo = useCallback((v: LatLng | null) => {
    setForm((f) => ({ ...f, lat: v ? v.lat : "", lng: v ? v.lng : "" }));
  }, []);

  // Total price and price per meter are two views of one value: each edit derives the other from the area.
  const setTotalPrice = (v: number) => {
    setPriceBasis("total");
    setForm((f) => {
      const area = Number(f.area) || 0;
      return { ...f, price: v, pricePerMeter: area && v ? Math.round(v / area) : 0 };
    });
  };
  const setPerMeterPrice = (v: number) => {
    setPriceBasis("meter");
    setForm((f) => {
      const area = Number(f.area) || 0;
      return { ...f, pricePerMeter: v, price: area && v ? v * area : 0 };
    });
  };
  const setArea = (v: number) => {
    setForm((f) => {
      const next = { ...f, area: v };
      if (priceBasis === "meter" && Number(f.pricePerMeter) && v) return { ...next, price: Number(f.pricePerMeter) * v };
      if (Number(f.price) && v) return { ...next, pricePerMeter: Math.round(Number(f.price) / v) };
      return next;
    });
  };
  const toggleFeature = (key: string) => {
    const current = (form.features as string[]) ?? [];
    update("features", current.includes(key) ? current.filter((x) => x !== key) : [...current, key]);
  };
  const addUrl = (field: "images" | "videos", url: string) => {
    if (!url.trim()) return;
    update(field, [...((form[field] as string[]) ?? []), url.trim()]);
  };
  const removeUrl = (field: "images" | "videos", idx: number) => {
    const list = (form[field] as string[]) ?? [];
    update(field, list.filter((_, i) => i !== idx));
  };
  const addAparatVideo = () => {
    if (!aparatEmbedUrl(aparatUrl)) { setMediaError("پیوند معتبر آپارات با شناسهٔ ویدیو وارد کنید."); return; }
    setMediaError("");
    addUrl("videos", aparatUrl.trim());
    setAparatUrl("");
  };

  // ─── Category-level pricing status ───────────────────────────────
  const requiresPayment = currentCategory?.requiresPackage || (currentCategory?.isPaid && (currentCategory?.freeListingPrice ?? 0) > 0);
  const perPostFee = currentCategory?.freeListingPrice ?? 0;

  const submit = async () => {
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        packageId: adminMode ? packageId || null : requiresPayment || listingBy === "agency" ? packageId : null,
        agencyId: listingBy === "agency" ? agencyId : null,
        userId: adminMode ? adminOwnerId : currentUser.id,
        ...(adminMode ? { status: adminStatus } : {}),
      };
      const res = await fetch(adminMode ? (editId ? `/api/admin/properties/${editId}` : "/api/admin/properties") : "/api/properties", {
        method: adminMode && editId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.ok && adminMode) {
        router.push(adminSuccessHref ?? "/admin/properties");
        router.refresh();
      } else if (data.ok) setDone({ id: data.id, slug: data.slug, expiresAt: data.expiresAt, suggestedPrice: data.suggestedPrice });
      else alert(data.error ?? "خطا در ثبت آگهی");
    } catch {
      alert("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally { setSubmitting(false); }
  };

  if (done) {
    return (
      <div className="rounded-box border border-primary/30 bg-primary/10 p-8 text-center">
        <div className="text-success"><Icon name="TickCircle" size={42} /></div>
        <h2 className="mt-4 text-xl font-semibold text-success">آگهی شما با موفقیت ثبت شد!</h2>
        <p className="mt-2 text-sm text-primary">آگهی پس از بررسی توسط کارشناسان منتشر می‌شود.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href={propertyHref(done.slug)} className="btn btn-primary">مشاهده آگهی</Link>
          <Link href="/dashboard" className="btn btn-primary btn-outline">پنل کاربری</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Listing-by toggle */}
      <div className="mb-4 rounded-box shadow-md bg-base-100 p-3">
        <div className="mb-2 text-xs font-medium text-base-content">ثبت به عنوان:</div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={isAgencyOnly}
            onClick={() => setListingBy("personal")}
            className={`flex-1 rounded-field border-2 p-3 text-xs font-medium transition disabled:opacity-40 ${listingBy === "personal" ? "border-primary/50 bg-primary/10 text-primary" : "border-base-300 text-base-content/60 hover:bg-base-200/60"}`}
          >
            <Icon name="User" size={15} /> مالک شخصی
          </button>
          <button
            type="button"
            disabled={ownedAgencies.length === 0}
            onClick={() => {
              setListingBy("agency");
              const agencyOwner = ownedAgencies.find((agency) => agency.id === agencyId)?.ownerId;
              if (adminMode && agencyOwner) {
                setAdminOwnerId(agencyOwner);
                const owner = adminOwners.find((item) => item.id === agencyOwner);
                if (owner) setForm((current) => ({ ...current, ownerName: owner.name, ownerPhone: owner.phone }));
              }
            }}
            className={`flex-1 rounded-field border-2 p-3 text-xs font-medium transition disabled:opacity-40 ${listingBy === "agency" ? "border-primary/50 bg-primary/10 text-primary" : "border-base-300 text-base-content/60 hover:bg-base-200/60"}`}
          >
            <Icon name="Buildings2" size={15} /> آژانس {ownedAgencies.length === 0 ? "(بدون آژانس ثبت شده)" : ""}
          </button>
        </div>
        {listingBy === "agency" && ownedAgencies.length > 0 ? (
          <div className="mt-3">
            <SelectInput value={agencyId} onChange={(e) => {
              const id = Number(e.target.value);
              setAgencyId(id);
              const agencyOwner = ownedAgencies.find((agency) => agency.id === id)?.ownerId;
              if (adminMode && agencyOwner) {
                setAdminOwnerId(agencyOwner);
                const owner = adminOwners.find((item) => item.id === agencyOwner);
                if (owner) setForm((current) => ({ ...current, ownerName: owner.name, ownerPhone: owner.phone }));
              }
            }} className="w-full">
              {ownedAgencies.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} {a.subscriptionActive ? "• اشتراک فعال" : "• بدون اشتراک"}
                </option>
              ))}
            </SelectInput>
            <div className="mt-2 rounded-field bg-base-200/60 p-2 text-xs text-base-content/60">
              {adminMode ? "مالک آگهی از حساب متصل به آژانس تعیین می‌شود." : <><Icon name="Lock1" size={13} className="ml-1 inline-block align-middle" /> شما فقط می‌توانید برای آژانس‌های تحت مالکیت خود آگهی ثبت کنید.</>}
            </div>
          </div>
        ) : null}
        {adminMode ? (
          <div className="mt-3">
            <label className="block text-xs font-medium text-base-content" htmlFor="admin-property-owner">حساب مالک آگهی</label>
            <SelectInput
              id="admin-property-owner"
              value={adminOwnerId}
              disabled={Boolean(listingBy === "agency" && ownedAgencies.find((agency) => agency.id === agencyId)?.ownerId)}
              onChange={(event) => {
                const id = Number(event.target.value);
                setAdminOwnerId(id);
                const owner = adminOwners.find((item) => item.id === id);
                if (owner) setForm((current) => ({ ...current, ownerName: owner.name, ownerPhone: owner.phone }));
              }}
              className="mt-2 w-full"
            >
              {adminOwners.map((owner) => <option key={owner.id} value={owner.id}>{owner.name} — {owner.phone}</option>)}
            </SelectInput>
          </div>
        ) : null}
      </div>

      {/* Category paid warning */}
      {!adminMode && currentCategory && requiresPayment && listingBy === "personal" ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-box border border-warning/30 bg-primary p-4 text-xs text-warning">
          <div className="flex-1">
            {currentCategory.requiresPackage
              ? <><Icon name="Ticket" size={14} className="ml-1 inline-block align-middle" /> برای ثبت آگهی در دسته «<b>{currentCategory.name}</b>» تهیه پکیج الزامی است.</>
              : <><Icon name="Wallet2" size={14} className="ml-1 inline-block align-middle" /> ثبت آگهی در دسته «<b>{currentCategory.name}</b>» به‌ازای هر آگهی <b className="font-num">{formatPrice(perPostFee)}</b> هزینه دارد.</>}
          </div>
          <button
            type="button"
            onClick={() => setPurchasePkg(packageId || packages[0]?.id || null)}
            className="btn btn-warning btn-sm"
          >
            <Icon name="Gift" size={14} /> خرید پکیج
          </button>
        </div>
      ) : null}

      {/* Purchase modal (inline) */}
      {!adminMode && purchasePkg ? (
        <PurchaseModal
          packageId={purchasePkg}
          onClose={() => setPurchasePkg(null)}
          defaultUser={{ name: currentUser.name, phone: currentUser.phone }}
        />
      ) : null}

      {/* Stepper */}
      <div className="mb-6 flex items-center gap-3">
        {[
          { n: 1, l: "دسته و موقعیت" },
          { n: 2, l: "مشخصات" },
          { n: 3, l: "قیمت و امکانات" },
          { n: 4, l: "رسانه‌ها" },
          { n: 5, l: "پکیج و ثبت" },
        ].map((s, i, arr) => (
          <div key={s.n} className="flex flex-1 items-center gap-2">
            <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-medium ${step >= s.n ? "bg-primary text-white" : "bg-base-300 text-base-content/60"}`}>
              {toFa(s.n)}
            </div>
            <div className="hidden text-xs font-semibold text-base-content md:block">{s.l}</div>
            {i < arr.length - 1 ? <div className={`h-1 flex-1 rounded-full ${step > s.n ? "bg-primary" : "bg-base-300"}`} /> : null}
          </div>
        ))}
      </div>

      <div className="rounded-box shadow-md bg-base-100 p-6">
        {step === 1 && (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="نوع آگهی">
              <SelectInput value={form.categoryId as number} onChange={(e) => update("categoryId", Number(e.target.value))} className="w-full">
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </SelectInput>
              <div className="mt-1 flex flex-wrap gap-x-3 text-2xs text-base-content/65"><span><Icon name="Gift" size={11} className="ml-1 inline-block align-middle" /> رایگان</span><span><Icon name="Wallet2" size={11} className="ml-1 inline-block align-middle" /> پرداختی</span><span><Icon name="Ticket" size={11} className="ml-1 inline-block align-middle" /> نیازمند پکیج</span></div>
            </Field>
            <Field label="شهر">
              <SelectInput value={form.cityId as number} onChange={(e) => update("cityId", Number(e.target.value))} className="w-full">
                {cities.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.provinceName})</option>)}
              </SelectInput>
            </Field>
            <Field label="آدرس کامل" className="md:col-span-2">
              <TextInput value={form.address as string} onChange={(e) => update("address", e.target.value)} className="w-full" placeholder="مثلاً: ولنجک، خیابان شهید عربی، کوچه دوم" />
            </Field>
            <Field label="موقعیت روی نقشه (اختیاری)" className="md:col-span-2" hint="اگر موقعیت ملک را روی نقشه مشخص کنید، آگهی روی نقشه شهر نمایش داده می‌شود.">
              <LocationPicker value={geoValue} onChange={setGeo} />
            </Field>
            <Field label="عنوان آگهی" className="md:col-span-2">
              <TextInput value={form.title as string} onChange={(e) => update("title", e.target.value)} className="w-full" placeholder="مثلاً: آپارتمان ۱۲۰ متری نوساز با ویو" />
            </Field>
            <Field label="توضیحات کامل" className="md:col-span-2">
              {editorMode === "offline"
                ? <OfflineTinyMCEEditor value={form.description as string} onChange={(value) => update("description", value)} purpose="property" packageId={packageId} label="توضیحات کامل ملک" />
                : <RichTextEditor value={form.description as string} onChange={(value) => update("description", value)} purpose="property" packageId={packageId} label="توضیحات کامل ملک" />}
            </Field>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            {currentCategory ? (
              <div className="rounded-field bg-base-200/60 p-3 text-xs text-base-content/70">
                مشخصات نمایش‌داده‌شده مخصوص «{currentCategory.name}» است؛ فیلدهایی که برای این دسته معنی ندارند پنهان شده‌اند.
              </div>
            ) : null}
            <div className="grid gap-4 md:grid-cols-3">
              <NumField label={profile.areaLabel} v={form.area as number} on={setArea} />
              {profile.fields.has("landArea") ? <NumField label="متراژ عرصه (متر)" v={form.landArea as number} on={(v) => update("landArea", v)} /> : null}
              {profile.fields.has("rooms") ? <NumField label="تعداد خواب" v={form.rooms as number} on={(v) => update("rooms", v)} /> : null}
              {profile.fields.has("bathrooms") ? <NumField label="تعداد سرویس" v={form.bathrooms as number} on={(v) => update("bathrooms", v)} /> : null}
              {profile.fields.has("floor") ? <NumField label="طبقه" v={form.floor as number} on={(v) => update("floor", v)} /> : null}
              {profile.fields.has("totalFloors") ? <NumField label="تعداد کل طبقات" v={form.totalFloors as number} on={(v) => update("totalFloors", v)} /> : null}
              {profile.fields.has("yearBuilt") ? <NumField label="سال ساخت (شمسی)" v={form.yearBuilt as number} on={(v) => update("yearBuilt", v)} /> : null}
              {profile.fields.has("documentType") ? (
                <Field label="نوع سند">
                  <SelectInput value={form.documentType as string} onChange={(e) => update("documentType", e.target.value)} className="w-full">
                    {["تک برگ", "شش دانگ", "قولنامه‌ای", "وکالتی", "سرقفلی", "مشاع"].map((d) => <option key={d} value={d}>{d}</option>)}
                  </SelectInput>
                </Field>
              ) : null}
              {profile.fields.has("direction") ? (
                <Field label="جهت">
                  <SelectInput value={form.direction as string} onChange={(e) => update("direction", e.target.value)} className="w-full">
                    {["شمالی", "جنوبی", "شرقی", "غربی", "دو نبش"].map((d) => <option key={d} value={d}>{d}</option>)}
                  </SelectInput>
                </Field>
              ) : null}
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              {(currentCategory?.dealType === "sale" || currentCategory?.dealType === "preSale") && (
                <>
                  <NumField label="قیمت کل فروش (تومان)" v={form.price as number} on={setTotalPrice} currency />
                  <NumField label="قیمت هر متر (تومان)" v={form.pricePerMeter as number} on={setPerMeterPrice} currency />
                  <div className="col-span-full rounded-field bg-base-200/60 p-2 text-xs text-base-content/70">
                    {Number(form.area) > 0
                      ? "یکی از دو مقدار را وارد کنید؛ دیگری بر اساس متراژ محاسبه می‌شود."
                      : <><Icon name="Lightbulb" size={13} className="ml-1 inline-block align-middle" /> برای محاسبه خودکار قیمت هر متر، ابتدا متراژ را در مرحله «مشخصات» وارد کنید.</>}
                  </div>
                </>
              )}
              {currentCategory?.dealType === "rent" && (
                <>
                  <NumField label="اجاره ماهانه (تومان)" v={form.rentPrice as number} on={(v) => update("rentPrice", v)} currency />
                  <NumField label="ودیعه / رهن (تومان)" v={form.mortgagePrice as number} on={(v) => update("mortgagePrice", v)} currency />
                </>
              )}
              {currentCategory?.dealType === "mortgage" && (
                <NumField label="مبلغ رهن کامل (تومان)" v={form.mortgagePrice as number} on={(v) => update("mortgagePrice", v)} currency />
              )}
              {currentCategory?.dealType === "daily" && (
                <>
                  <NumField label="اجاره هر شب (تومان) — پیش‌فرض" v={form.dailyPrice as number} on={(v) => update("dailyPrice", v)} currency />
                  <NumField label="کمیسیون رزرو (٪)" v={form.bookingCommissionRate as number} on={(v) => update("bookingCommissionRate", v)} />
                  <div className="col-span-full rounded-box border border-primary/30 bg-primary/10 p-4">
                    <div className="mb-3 flex items-center gap-1 text-xs font-medium text-primary"><Icon name="House2" size={14} /> گزینه‌های اقامتگاه</div>
                    <div className="grid gap-3 md:grid-cols-2">
                      <label className="flex cursor-pointer items-center gap-2 rounded-field bg-base-100 p-3 text-xs">
                        <input type="checkbox" checked={!!form.askGuestCount} onChange={(e) => update("askGuestCount", e.target.checked)} className="checkbox checkbox-primary" />
                        <span className="inline-flex items-center gap-1"><Icon name="People" size={14} /> پرسیدن تعداد نفرات در فرم رزرو</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 rounded-field bg-base-100 p-3 text-xs">
                        <input type="checkbox" checked={!!form.askCarCount} onChange={(e) => update("askCarCount", e.target.checked)} className="checkbox checkbox-primary" />
                        <span className="inline-flex items-center gap-1"><Icon name="Car" size={14} /> پرسیدن تعداد ماشین در فرم رزرو</span>
                      </label>
                      {form.askGuestCount ? (
                        <NumField label="حداکثر ظرفیت نفرات" v={form.maxGuests as number} on={(v) => update("maxGuests", v)} />
                      ) : null}
                      {form.askCarCount ? (
                        <NumField label="حداکثر ظرفیت پارکینگ" v={form.maxCars as number} on={(v) => update("maxCars", v)} />
                      ) : null}
                    </div>
                  </div>
                  <div className="col-span-full rounded-field bg-warning/10 p-2 text-xs text-warning">
                    <Icon name="Lightbulb" size={13} className="ml-1 inline-block align-middle" /> پس از ثبت، می‌توانید از پنل میزبان قیمت‌های متفاوت برای تاریخ‌های خاص (نوروز، تعطیلات) تعریف کنید.
                  </div>
                </>
              )}
            </div>
            <div>
              <div className="mb-3 text-xs font-medium text-base-content">امکانات ملک (بر اساس دسته)</div>
              {Object.keys(dynamicFeatures).length === 0 ? (
                <div className="rounded-box border border-dashed border-base-300 p-8 text-center text-xs text-base-content/60">
                  برای این دسته امکاناتی تعریف نشده — از پنل مدیریت اضافه کنید.
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(dynamicFeatures).map(([groupName, items]) => (
                    <div key={groupName}>
                      <div className="mb-2 text-xs font-medium text-base-content/60">{groupName}</div>
                      <div className="flex flex-wrap gap-2">
                        {items.map((f) => {
                          const active = (form.features as string[])?.includes(f.key);
                          return (
                            <button
                              type="button"
                              key={f.id}
                              onClick={() => toggleFeature(f.key)}
                              className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${active ? "border-primary/50 bg-primary/10 text-primary" : "border-base-300 text-base-content/70 hover:bg-base-200/60"}`}
                            >
                              {active ? <Icon name="TickCircle" size={14} /> : null}{f.icon ? <Icon name={resolveIconName(f.icon)} size={14} /> : null}{f.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {step === 4 && (
          <div className="space-y-5">
            <div className="rounded-box bg-primary/10 p-3 text-xs text-primary">
              تصویر شاخص، گالری عکس، پلان دوبعدی و ویدیوی معرفی را بارگذاری کنید؛ برای ویدیو امکان افزودن پیوند آپارات هم هست.
              <br />
              <span className="text-2xs opacity-80">محدودیت‌ها طبق پکیج انتخابی اعمال می‌شود.</span>
            </div>
            {adminMode ? <Field label="پکیج تعیین‌کننده سقف بارگذاری">
              <SelectInput value={packageId} onChange={(event) => setPackageId(Number(event.target.value))} className="w-full">
                {packages.map((pkg) => <option key={pkg.id} value={pkg.id}>{pkg.name} · {toFa(pkg.maxImages)} تصویر · {toFa(pkg.maxVideos)} ویدیو</option>)}
              </SelectInput>
            </Field> : null}
            <MediaUploadField label="تصویر اصلی آگهی" purpose="property" value={form.coverImage as string} onChange={(v) => update("coverImage", typeof v === "string" ? v : "")} hint="تصویر اصلی در کارت‌ها و صفحهٔ ملک نمایش داده می‌شود." />
            <MediaUploadField label="گالری تصاویر" purpose="property" value={(form.images as string[]) ?? []} onChange={(v) => update("images", Array.isArray(v) ? v : [])} multiple maxFiles={currentPackage?.maxImages ?? 5} hint="تصاویر تا سقف مجاز پکیج انتخاب می‌شوند." />
            <div className="space-y-3"><MediaUploadField label={`ویدیوی ملک (${toFa((form.videos as string[])?.length ?? 0)}/${toFa(currentPackage?.maxVideos ?? 0)})`} purpose="property-video" value={(form.videos as string[]) ?? []} onChange={(v) => update("videos", Array.isArray(v) ? v : [])} multiple maxFiles={currentPackage?.maxVideos ?? 0} packageId={packageId} hint="فایل MP4 یا WebM تا ۲۵ مگابایت؛ سقف تعداد تابع پکیج است." />
              <div className="flex flex-wrap gap-2"><TextInput value={aparatUrl} onChange={(e) => setAparatUrl(e.target.value)} placeholder="پیوند ویدیوی آپارات" dir="ltr" className="flex-1 text-left" /><button type="button" disabled={!aparatUrl.trim() || (form.videos as string[]).length >= (currentPackage?.maxVideos ?? 0)} onClick={addAparatVideo} className="btn btn-secondary btn-outline btn-sm">افزودن آپارات</button></div>
              {mediaError && <p role="alert" className="text-xs text-error">{mediaError}</p>}
              {(form.videos as string[]).length > 0 && <div className="flex flex-wrap gap-2">{(form.videos as string[]).map((url, index) => <div key={`${url}-${index}`} className="flex max-w-full items-center gap-2 rounded-field border border-base-300 bg-base-200/60 px-3 py-2 text-xs"><span className="max-w-64 truncate" dir="ltr">{url}</span><button type="button" onClick={() => removeUrl("videos", index)} className="text-error">حذف</button></div>)}</div>}</div>
            {currentPackage?.allowVirtualTour ? (
              <UrlListField label="لینک تور مجازی ۳۶۰°" value={(form.virtualTourUrl as string) || ""} onChange={(v) => update("virtualTourUrl", v)} placeholder="https://kuula.co/... یا https://theasys.io/..." />
            ) : (
              <div className="rounded-field border border-dashed border-base-300 p-3 text-xs text-base-content/60">
                <Icon name="Lock1" size={13} className="ml-1 inline-block align-middle" /> برای افزودن تور مجازی، پکیج آژانس (Enterprise) را انتخاب کنید.
              </div>
            )}
            <MediaUploadField label="پلان دوبعدی ساختمان" purpose="property" value={form.floorPlanUrl as string} onChange={(v) => update("floorPlanUrl", typeof v === "string" ? v : "")} hint="تصویر باکیفیت JPG، PNG یا WebP بارگذاری کنید." />
            <UrlListField label="فایل سه‌بعدی (لینک Sketchfab یا GLB)" value={(form.threeDModelUrl as string) || ""} onChange={(v) => update("threeDModelUrl", v)} />
            <MediaUploadField label="بروشور PDF" purpose="property-pdf" value={(form.brochureUrl as string) || ""} onChange={(v) => update("brochureUrl", typeof v === "string" ? v : "")} hint="فایل PDF تا ۲۰ مگابایت بارگذاری کنید؛ پس از بارگذاری می‌توانید فایل را مشاهده یا حذف کنید." />
          </div>
        )}
        {step === 5 && (
          <div className="space-y-6">
            {(adminMode || requiresPayment || listingBy === "agency") ? (
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="flex items-center gap-1 text-xs font-medium text-base-content">{!adminMode ? <Icon name="Gift" size={14} /> : null}{adminMode ? "ظرفیت رسانه و مدت اعتبار آگهی" : "انتخاب پکیج انتشار"}</span>
                  {!adminMode ? <button
                    type="button"
                    onClick={() => setPurchasePkg(packageId || packages[0]?.id || null)}
                    className="btn btn-primary btn-sm"
                  >
                    <Icon name="Ticket" size={14} /> خرید پکیج
                  </button> : null}
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                  {packages.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setPackageId(p.id)}
                      className={`cursor-pointer rounded-box border-2 p-4 text-right transition ${packageId === p.id ? "border-primary/50 bg-primary/10" : "border-base-300 hover:bg-base-200/60"}`}
                    >
                      <div className="text-sm font-medium text-base-content">{p.name}</div>
                      {!adminMode ? <div className="mt-1 text-lg font-semibold text-primary font-num">{p.price === 0 ? "رایگان" : formatPrice(p.price)}</div> : null}
                      <div className="mt-2 space-y-1 text-2xs text-base-content/60">
                        <div className="flex items-center gap-1"><Icon name="Clock" size={12} /> {toFa(p.durationDays)} روز اعتبار</div>
                        <div className="flex items-center gap-1"><Icon name="Image" size={12} /> {toFa(p.maxImages)} تصویر • <Icon name="Play" size={12} /> {toFa(p.maxVideos)} ویدیو</div>
                        {p.allowVirtualTour ? <div><Icon name="TickCircle" size={16} className="inline-block align-middle" /> تور مجازی ۳۶۰°</div> : null}
                        {p.allowFeatured ? <div className="flex items-center gap-1"><Icon name="Star1" size={12} /> نمایش ویژه</div> : null}
                      </div>
                      {!adminMode && p.price > 0 ? (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setPurchasePkg(p.id); }}
                          className="btn btn-primary btn-outline mt-3 w-full"
                        >
                          خرید این پکیج <Icon name="ArrowLeft2" size={16} className="inline-block align-middle" />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
                {adminMode ? <p className="mt-3 rounded-box bg-base-200/60 p-3 text-xs text-base-content/70">این انتخاب فقط ظرفیت رسانه و مدت اعتبار آگهی را مشخص می‌کند؛ ثبت مدیریتی بدون پرداخت انجام می‌شود.</p> : null}
              </div>
            ) : (
              <div className="rounded-box bg-primary/10 p-4 text-center text-sm text-primary">
                <Icon name="Gift" size={16} className="ml-1 inline-block align-middle" /> ثبت آگهی در این دسته کاملاً <b>رایگان</b> است.
              </div>
            )}
            {adminMode ? (
              <Field label="وضعیت انتشار آگهی">
                <SelectInput value={adminStatus} onChange={(event) => setAdminStatus(event.target.value as typeof adminStatus)} className="w-full">
                  <option value="pending">در انتظار بررسی</option>
                  <option value="published">منتشر شود</option>
                  <option value="draft">پیش‌نویس</option>
                  <option value="rejected">رد شده</option>
                  <option value="archived">آرشیو</option>
                  <option value="expired">منقضی</option>
                </SelectInput>
              </Field>
            ) : null}
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="نام و نام خانوادگی">
                <TextInput value={form.ownerName as string} onChange={(e) => update("ownerName", e.target.value)} className="w-full" />
              </Field>
              <Field label="شماره تماس">
                <TextInput value={form.ownerPhone as string} onChange={(e) => update("ownerPhone", e.target.value)} className="w-full font-num" placeholder="09xxxxxxxxx" />
              </Field>
            </div>
            <div className="rounded-box bg-base-200/60 p-3 text-xs leading-6 text-base-content/70">
              {adminMode ? "مدت اعتبار آگهی از پکیج انتخاب‌شده محاسبه می‌شود. پیش‌نویس‌ها تا زمان انتشار منقضی نمی‌شوند." : `پس از ثبت آگهی، مدت اعتبار شما ${toFa(currentPackage?.durationDays ?? 30)} روز خواهد بود. در پایان این مدت، آگهی به‌طور خودکار به آرشیو منتقل می‌شود.`}
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-between border-t border-base-300 pt-6">
          <button type="button" disabled={step === 1} onClick={() => setStep((s) => Math.max(1, s - 1))} className="btn btn-secondary btn-outline">
            <Icon name="ArrowRight2" size={18} className="inline-block align-middle" /> مرحله قبل
          </button>
          {step < 5 ? (
            <button type="button" onClick={() => setStep((s) => Math.min(5, s + 1))} className="btn btn-primary">
              مرحله بعد <Icon name="ArrowLeft2" size={18} className="inline-block align-middle" />
            </button>
          ) : (
            <button type="button" disabled={submitting} onClick={submit} className="btn btn-primary">
              {submitting ? (editId ? "در حال ذخیره..." : "در حال ثبت...") : (editId ? "ذخیره تغییرات آگهی" : "ثبت آگهی")}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function NumField({ label, v, on, currency = false }: { label: string; v: number; on: (n: number) => void; currency?: boolean }) {
  return (
    <Field label={label}>
      {currency
        ? <CurrencyInput value={v} onValueChange={on} className="w-full font-num" />
        : <TextInput type="number" value={v || ""} onChange={(e) => on(Number(e.target.value) || 0)} className="w-full font-num" />}
    </Field>
  );
}

function UrlListField({
  label, value, onChange, values, onAdd, onRemove, multi, placeholder, disabled, disabledHint,
}: {
  label: string;
  value?: string;
  onChange?: (v: string) => void;
  values?: string[];
  onAdd?: (v: string) => void;
  onRemove?: (i: number) => void;
  multi?: boolean;
  placeholder?: string;
  disabled?: boolean;
  disabledHint?: string;
}) {
  const [pending, setPending] = useState("");
  return (
    <div>
      <div className="mb-2 text-xs font-medium text-base-content">{label}</div>
      {!multi ? (
        <TextInput value={value ?? ""} onChange={(e) => onChange?.(e.target.value)} className="w-full" placeholder={placeholder ?? "https://..."} />
      ) : (
        <>
          <div className="flex gap-2">
            <TextInput value={pending} onChange={(e) => setPending(e.target.value)} disabled={disabled} className="flex-1" placeholder={placeholder ?? "https://..."} />
            <button type="button" disabled={disabled || !pending.trim()} onClick={() => { onAdd?.(pending); setPending(""); }} className="btn btn-primary btn-sm">+ افزودن</button>
          </div>
          {disabled && disabledHint ? <div className="mt-1 text-2xs text-warning">{disabledHint}</div> : null}
          {values && values.length > 0 ? (
            <div className="mt-2 space-y-1">
              {values.map((u, i) => (
                <div key={i} className="flex items-center gap-2 rounded-field border border-base-300 bg-base-200/60 p-2 text-xs">
                  <span className="line-clamp-1 flex-1 text-base-content">{u}</span>
                  <button type="button" onClick={() => onRemove?.(i)} className="text-error"><Icon name="CloseLine" size={18} /></button>
                </div>
              ))}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

/** Fills the per-meter price from the total when an existing listing has only the total stored. */
function withDerivedPerMeter<T extends Record<string, string | number | boolean | string[]>>(form: T): T {
  const price = Number(form.price) || 0;
  const area = Number(form.area) || 0;
  if (!Number(form.pricePerMeter) && price && area) return { ...form, pricePerMeter: Math.round(price / area) };
  return form;
}
