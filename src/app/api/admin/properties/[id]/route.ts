import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { agencies, categories, cities, packages as packageTable, properties, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { aparatEmbedUrl } from "@/lib/rich-content";
import { richTextToPlainText, sanitizeRichHtml } from "@/lib/rich-html";
import { applyCategoryFields } from "@/lib/category-profile";
import { keepCategoryFeatures } from "@/lib/category-features";
import { GEO_ERROR, parseGeoPoint } from "@/lib/geo";

export const dynamic = "force-dynamic";

function optionalInteger(value: unknown, max = Number.MAX_SAFE_INTEGER): number | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isSafeInteger(number) || number < 0 || number > max) return undefined;
  return number;
}

function validMediaUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2000 || value.startsWith("//")) return false;
  if (/^\/api\/media\/[0-9a-f-]{36}$/i.test(value)) return true;
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; }
}

const statuses = new Set(["pending", "published", "draft", "rejected", "archived", "expired"]);

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ ok: false, error: "شناسه آگهی نامعتبر است." }, { status: 400 });
  const [existing] = await db.select().from(properties).where(eq(properties.id, id)).limit(1);
  if (!existing) return NextResponse.json({ ok: false, error: "آگهی پیدا نشد." }, { status: 404 });
  const data = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!data) return NextResponse.json({ ok: false, error: "اطلاعات آگهی نامعتبر است." }, { status: 400 });

  // Keep the compact status/flag actions used by the table alongside full edits.
  if (typeof data.title !== "string") {
    const update: Record<string, unknown> = {};
    if (typeof data.status === "string" && statuses.has(data.status)) {
      update.status = data.status;
      // A listing that becomes published now is new to visitors: its date starts from approval.
      update.publishedAt = data.status === "published" ? (existing.status === "published" && existing.publishedAt ? existing.publishedAt : new Date()) : null;
      if (data.status === "draft") update.expiresAt = null;
    }
    for (const key of ["isFeatured", "isVerified", "isUrgent", "isLadder", "manualPriceOverride"] as const) {
      if (typeof data[key] === "boolean") update[key] = data[key];
    }
    if (data.expiresAt !== undefined) {
      const expiresAt = data.expiresAt ? new Date(String(data.expiresAt)) : null;
      if (expiresAt && Number.isNaN(expiresAt.getTime())) return NextResponse.json({ ok: false, error: "تاریخ انقضا معتبر نیست." }, { status: 400 });
      update.expiresAt = expiresAt;
    }
    for (const key of ["price", "suggestedPrice", "suggestedPricePerMeter"] as const) {
      if (data[key] === null) update[key] = null;
      else if (data[key] !== undefined) {
        const value = optionalInteger(data[key]);
        if (value === undefined) return NextResponse.json({ ok: false, error: "مبلغ آگهی معتبر نیست." }, { status: 400 });
        update[key] = value;
      }
    }
    if (!Object.keys(update).length) return NextResponse.json({ ok: false, error: "تغییری برای ذخیره وجود ندارد." }, { status: 400 });
    const [property] = await db.update(properties).set(update).where(eq(properties.id, id)).returning();
    return NextResponse.json({ ok: true, property });
  }

  const title = data.title.trim();
  const description = sanitizeRichHtml(typeof data.description === "string" ? data.description.trim() : "");
  const categoryId = optionalInteger(data.categoryId, 2_147_483_647);
  const cityId = optionalInteger(data.cityId, 2_147_483_647);
  const agencyId = optionalInteger(data.agencyId, 2_147_483_647);
  const userId = optionalInteger(data.userId, 2_147_483_647);
  const packageId = optionalInteger(data.packageId, 2_147_483_647);
  const fields = {
    area: optionalInteger(data.area, 2_147_483_647),
    landArea: optionalInteger(data.landArea, 2_147_483_647),
    rooms: optionalInteger(data.rooms, 2_147_483_647),
    bathrooms: optionalInteger(data.bathrooms, 2_147_483_647),
    floor: optionalInteger(data.floor, 2_147_483_647),
    totalFloors: optionalInteger(data.totalFloors, 2_147_483_647),
    yearBuilt: optionalInteger(data.yearBuilt, 2_147_483_647),
    price: optionalInteger(data.price),
    rentPrice: optionalInteger(data.rentPrice),
    mortgagePrice: optionalInteger(data.mortgagePrice),
    dailyPrice: optionalInteger(data.dailyPrice),
    commissionRate: optionalInteger(data.bookingCommissionRate, 100),
    maxGuests: optionalInteger(data.maxGuests, 2_147_483_647),
    maxCars: optionalInteger(data.maxCars, 2_147_483_647),
  };
  const status = typeof data.status === "string" ? data.status : existing.status;
  if (title.length < 6 || title.length > 240) return NextResponse.json({ ok: false, error: "عنوان آگهی باید بین ۶ تا ۲۴۰ نویسه باشد." }, { status: 400 });
  if (richTextToPlainText(description).length < 20) return NextResponse.json({ ok: false, error: "توضیحات آگهی باید حداقل ۲۰ نویسه داشته باشد." }, { status: 400 });
  if (!categoryId || !cityId || categoryId === undefined || cityId === undefined) return NextResponse.json({ ok: false, error: "دسته‌بندی و شهر را انتخاب کنید." }, { status: 400 });
  if ([agencyId, userId, packageId, ...Object.values(fields)].some((value) => value === undefined)) return NextResponse.json({ ok: false, error: "یکی از مقادیر عددی واردشده معتبر نیست." }, { status: 400 });
  if (!statuses.has(status)) return NextResponse.json({ ok: false, error: "وضعیت آگهی معتبر نیست." }, { status: 400 });

  const address = typeof data.address === "string" ? data.address.trim() : "";
  const documentType = typeof data.documentType === "string" ? data.documentType.trim() : "";
  const direction = typeof data.direction === "string" ? data.direction.trim() : "";
  if (address.length > 2000 || documentType.length > 40 || direction.length > 40) return NextResponse.json({ ok: false, error: "یکی از مشخصات ملک بیش از حد مجاز است." }, { status: 400 });
  const geo = parseGeoPoint(data.lat, data.lng);
  if (!geo.ok) return NextResponse.json({ ok: false, error: GEO_ERROR }, { status: 400 });
  const coverImage = data.coverImage == null || data.coverImage === "" ? null : data.coverImage;
  const floorPlanUrl = data.floorPlanUrl == null || data.floorPlanUrl === "" ? null : data.floorPlanUrl;
  const virtualTourUrl = data.virtualTourUrl == null || data.virtualTourUrl === "" ? null : data.virtualTourUrl;
  const threeDModelUrl = data.threeDModelUrl == null || data.threeDModelUrl === "" ? null : data.threeDModelUrl;
  const brochureUrl = data.brochureUrl == null || data.brochureUrl === "" ? null : data.brochureUrl;
  const images = data.images === undefined ? [] : data.images;
  const videos = data.videos === undefined ? [] : data.videos;
  const features = data.features === undefined ? [] : data.features;
  if ([coverImage, floorPlanUrl, virtualTourUrl, threeDModelUrl, brochureUrl].some((url) => url !== null && !validMediaUrl(url))) return NextResponse.json({ ok: false, error: "یکی از پیوندهای رسانه‌ای معتبر نیست." }, { status: 400 });
  if (!Array.isArray(images) || images.some((url) => !validMediaUrl(url))) return NextResponse.json({ ok: false, error: "گالری تصاویر معتبر نیست." }, { status: 400 });
  if (!Array.isArray(videos) || videos.some((url) => !validMediaUrl(url) || (url.includes("aparat.com") && !aparatEmbedUrl(url)))) return NextResponse.json({ ok: false, error: "ویدیوها یا پیوندهای آپارات معتبر نیستند." }, { status: 400 });
  if (!Array.isArray(features) || features.length > 100 || features.some((item) => typeof item !== "string" || item.length > 120)) return NextResponse.json({ ok: false, error: "امکانات انتخاب‌شده معتبر نیستند." }, { status: 400 });

  const [category] = await db.select().from(categories).where(eq(categories.id, categoryId)).limit(1);
  const [city] = await db.select().from(cities).where(eq(cities.id, cityId)).limit(1);
  if (!category || !city) return NextResponse.json({ ok: false, error: "دسته‌بندی یا شهر پیدا نشد." }, { status: 404 });
  let selectedAgency: { id: number; ownerId: number | null } | null = null;
  if (agencyId) {
    const [agency] = await db.select({ id: agencies.id, ownerId: agencies.ownerId }).from(agencies).where(eq(agencies.id, agencyId)).limit(1);
    if (!agency) return NextResponse.json({ ok: false, error: "آژانس پیدا نشد." }, { status: 404 });
    selectedAgency = agency;
  }
  if (userId) {
    const [owner] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);
    if (!owner) return NextResponse.json({ ok: false, error: "حساب مالک پیدا نشد." }, { status: 404 });
  }
  const ownerId = selectedAgency?.ownerId ?? userId ?? null;
  if (!ownerId) return NextResponse.json({ ok: false, error: "حساب مالک آگهی را انتخاب کنید." }, { status: 400 });
  if (selectedAgency?.ownerId && userId && selectedAgency.ownerId !== userId) return NextResponse.json({ ok: false, error: "حساب مالک با آژانس انتخاب‌شده هم‌خوانی ندارد." }, { status: 400 });

  let durationDays = 30;
  let maxImages = 5;
  let maxVideos = 0;
  let allowVirtualTour = false;
  if (packageId) {
    const [pkg] = await db.select().from(packageTable).where(eq(packageTable.id, packageId)).limit(1);
    if (!pkg) return NextResponse.json({ ok: false, error: "پکیج انتخاب‌شده پیدا نشد." }, { status: 404 });
    durationDays = pkg.durationDays;
    maxImages = pkg.maxImages;
    maxVideos = pkg.maxVideos;
    allowVirtualTour = pkg.allowVirtualTour;
  }
  if (images.length > maxImages || videos.length > maxVideos) return NextResponse.json({ ok: false, error: "تعداد رسانه‌ها از سقف پکیج انتخاب‌شده بیشتر است." }, { status: 400 });
  const now = new Date();
  const specs = applyCategoryFields(category.slug, {
    area: fields.area ?? null, landArea: fields.landArea ?? null, rooms: fields.rooms ?? null,
    bathrooms: fields.bathrooms ?? null, floor: fields.floor ?? null, totalFloors: fields.totalFloors ?? null,
    yearBuilt: fields.yearBuilt ?? null, documentType: documentType || null, direction: direction || null,
  });
  const isSale = category.dealType === "sale" || category.dealType === "preSale";
  const enteredPricePerMeter = (optionalInteger(data.pricePerMeter) ?? 0);
  const salePrice = isSale ? (fields.price || (enteredPricePerMeter && specs.area ? enteredPricePerMeter * specs.area : null)) || null : null;
  const finalFeatures = await keepCategoryFeatures(category.id, features as string[]);
  const [property] = await db.update(properties).set({
    title,
    description,
    categoryId,
    cityId,
    provinceId: city.provinceId,
    agencyId: selectedAgency?.id ?? null,
    userId: ownerId,
    address: address || null,
    lat: geo.value?.lat ?? null,
    lng: geo.value?.lng ?? null,
    price: salePrice,
    pricePerMeter: salePrice && specs.area ? Math.round(salePrice / specs.area) : null,
    rentPrice: category.dealType === "rent" ? fields.rentPrice ?? null : null,
    mortgagePrice: category.dealType === "rent" || category.dealType === "mortgage" ? fields.mortgagePrice ?? null : null,
    dailyPrice: category.dealType === "daily" ? fields.dailyPrice ?? null : null,
    ...specs,
    bookingCommissionRate: category.dealType === "daily" ? fields.commissionRate ?? 10 : null,
    maxGuests: category.dealType === "daily" ? fields.maxGuests ?? null : null,
    maxCars: category.dealType === "daily" ? fields.maxCars ?? null : null,
    askGuestCount: category.dealType === "daily" ? Boolean(data.askGuestCount) : false,
    askCarCount: category.dealType === "daily" ? Boolean(data.askCarCount) : false,
    features: finalFeatures,
    coverImage: coverImage as string | null,
    images: images as string[],
    videos: videos as string[],
    virtualTourUrl: allowVirtualTour ? virtualTourUrl as string | null : null,
    floorPlanUrl: floorPlanUrl as string | null,
    threeDModelUrl: threeDModelUrl as string | null,
    brochureUrl: brochureUrl as string | null,
    hasTour: Boolean(allowVirtualTour && virtualTourUrl),
    status,
    publishedAt: status === "published" ? (existing.status === "published" && existing.publishedAt ? existing.publishedAt : now) : null,
    expiresAt: status === "draft" ? null : existing.expiresAt ?? new Date(now.getTime() + durationDays * 86400000),
    metaTitle: `${title} | املاک‌یاب`.slice(0, 240),
    metaDescription: richTextToPlainText(description).slice(0, 155),
    metaKeywords: `${category.name},${city.name},${fields.area ? `${fields.area} متر` : ""}`,
  }).where(eq(properties.id, id)).returning();
  return NextResponse.json({ ok: true, property });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ ok: false, error: "شناسه آگهی نامعتبر است." }, { status: 400 });
  await db.delete(properties).where(eq(properties.id, id));
  return NextResponse.json({ ok: true });
}
