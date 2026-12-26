import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { agencies, categories, cities, packages as packageTable, properties, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { aparatEmbedUrl } from "@/lib/rich-content";
import { richTextToPlainText, sanitizeRichHtml } from "@/lib/rich-html";
import { applyCategoryFields } from "@/lib/category-profile";
import { keepCategoryFeatures } from "@/lib/category-features";
import { GEO_ERROR, parseGeoPoint } from "@/lib/geo";

export const dynamic = "force-dynamic";

const DEFAULT_COVER = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop";

function optionalInteger(value: unknown, max = Number.MAX_SAFE_INTEGER): number | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isSafeInteger(number) || number < 0 || number > max) return undefined;
  return number;
}

function validMediaUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2000 || value.startsWith("//")) return false;
  if (/^\/api\/media\/[0-9a-f-]{36}$/i.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function optionalText(value: unknown, maxLength: number): string | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || value.length > maxLength) return undefined;
  return value.trim() || null;
}

export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });

  const data = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!data) return NextResponse.json({ ok: false, error: "اطلاعات آگهی نامعتبر است." }, { status: 400 });

  const title = typeof data.title === "string" ? data.title.trim() : "";
  const description = sanitizeRichHtml(typeof data.description === "string" ? data.description.trim() : "");
  const categoryId = optionalInteger(data.categoryId, 2_147_483_647);
  const cityId = optionalInteger(data.cityId, 2_147_483_647);
  const agencyId = optionalInteger(data.agencyId, 2_147_483_647);
  const userId = optionalInteger(data.userId, 2_147_483_647);
  const packageId = optionalInteger(data.packageId, 2_147_483_647);
  const area = optionalInteger(data.area, 2_147_483_647);
  const landArea = optionalInteger(data.landArea, 2_147_483_647);
  const rooms = optionalInteger(data.rooms, 2_147_483_647);
  const bathrooms = optionalInteger(data.bathrooms, 2_147_483_647);
  const floor = optionalInteger(data.floor, 2_147_483_647);
  const totalFloors = optionalInteger(data.totalFloors, 2_147_483_647);
  const yearBuilt = optionalInteger(data.yearBuilt, 2_147_483_647);
  const price = optionalInteger(data.price);
  const rentPrice = optionalInteger(data.rentPrice);
  const mortgagePrice = optionalInteger(data.mortgagePrice);
  const dailyPrice = optionalInteger(data.dailyPrice);
  const commissionRate = optionalInteger(data.bookingCommissionRate, 100);
  const maxGuests = optionalInteger(data.maxGuests, 2_147_483_647);
  const maxCars = optionalInteger(data.maxCars, 2_147_483_647);
  const enteredPricePerMeter = optionalInteger(data.pricePerMeter) ?? 0;
  const status = typeof data.status === "string" ? data.status : "pending";

  if (title.length < 6 || title.length > 240) return NextResponse.json({ ok: false, error: "عنوان آگهی باید بین ۶ تا ۲۴۰ نویسه باشد." }, { status: 400 });
  if (richTextToPlainText(description).length < 20) return NextResponse.json({ ok: false, error: "توضیحات آگهی باید حداقل ۲۰ نویسه داشته باشد." }, { status: 400 });
  if (!categoryId || !cityId || categoryId === undefined || cityId === undefined) return NextResponse.json({ ok: false, error: "دسته‌بندی و شهر را انتخاب کنید." }, { status: 400 });
  if ([agencyId, userId, packageId, area, landArea, rooms, bathrooms, floor, totalFloors, yearBuilt, price, rentPrice, mortgagePrice, dailyPrice, commissionRate, maxGuests, maxCars].some((value) => value === undefined)) {
    return NextResponse.json({ ok: false, error: "یکی از مقادیر عددی واردشده معتبر نیست." }, { status: 400 });
  }
  if (!(status === "pending" || status === "published" || status === "draft")) return NextResponse.json({ ok: false, error: "وضعیت آگهی معتبر نیست." }, { status: 400 });

  const address = optionalText(data.address, 2000);
  const documentType = optionalText(data.documentType, 40);
  const direction = optionalText(data.direction, 40);
  if (address === undefined || documentType === undefined || direction === undefined) return NextResponse.json({ ok: false, error: "متن نشانی یا مشخصات ملک معتبر نیست." }, { status: 400 });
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
  if (coverImage !== null && !validMediaUrl(coverImage)) return NextResponse.json({ ok: false, error: "تصویر اصلی معتبر نیست." }, { status: 400 });
  if (floorPlanUrl !== null && !validMediaUrl(floorPlanUrl)) return NextResponse.json({ ok: false, error: "پلان ملک معتبر نیست." }, { status: 400 });
  if (virtualTourUrl !== null && !validMediaUrl(virtualTourUrl)) return NextResponse.json({ ok: false, error: "پیوند تور مجازی معتبر نیست." }, { status: 400 });
  if (threeDModelUrl !== null && !validMediaUrl(threeDModelUrl)) return NextResponse.json({ ok: false, error: "پیوند فایل سه‌بعدی معتبر نیست." }, { status: 400 });
  if (brochureUrl !== null && !validMediaUrl(brochureUrl)) return NextResponse.json({ ok: false, error: "پیوند بروشور معتبر نیست." }, { status: 400 });
  if (!Array.isArray(images) || images.some((url) => !validMediaUrl(url))) return NextResponse.json({ ok: false, error: "گالری تصاویر معتبر نیست." }, { status: 400 });
  if (!Array.isArray(videos) || videos.some((url) => !validMediaUrl(url) || (url.includes("aparat.com") && !aparatEmbedUrl(url)))) return NextResponse.json({ ok: false, error: "ویدیوها یا پیوندهای آپارات معتبر نیستند." }, { status: 400 });
  if (!Array.isArray(features) || features.length > 100 || features.some((feature) => typeof feature !== "string" || feature.length > 120)) return NextResponse.json({ ok: false, error: "امکانات انتخاب‌شده معتبر نیستند." }, { status: 400 });

  const [category] = await db.select().from(categories).where(eq(categories.id, categoryId)).limit(1);
  const [city] = await db.select().from(cities).where(eq(cities.id, cityId)).limit(1);
  if (!category || !city) return NextResponse.json({ ok: false, error: "دسته‌بندی یا شهر پیدا نشد." }, { status: 404 });

  let selectedAgency: { id: number; ownerId: number | null } | null = null;
  if (agencyId) {
    const [agency] = await db.select({ id: agencies.id, ownerId: agencies.ownerId }).from(agencies).where(eq(agencies.id, agencyId)).limit(1);
    if (!agency) return NextResponse.json({ ok: false, error: "آژانس انتخاب‌شده پیدا نشد." }, { status: 404 });
    selectedAgency = agency;
  }
  if (userId) {
    const [owner] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);
    if (!owner) return NextResponse.json({ ok: false, error: "حساب مالک انتخاب‌شده پیدا نشد." }, { status: 404 });
  }
  const propertyOwnerId = selectedAgency?.ownerId ?? userId ?? null;
  if (!propertyOwnerId) return NextResponse.json({ ok: false, error: "حساب مالک یا آژانسی با حساب متصل انتخاب کنید." }, { status: 400 });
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
  const slug = (slugify(title).slice(0, 60) || "property") + "-" + randomUUID().slice(0, 8);
  const resolvedCover = coverImage as string | null ?? DEFAULT_COVER;
  const dealType = category.dealType;
  const specs = applyCategoryFields(category.slug, {
    area: area ?? null, landArea: landArea ?? null, rooms: rooms ?? null, bathrooms: bathrooms ?? null,
    floor: floor ?? null, totalFloors: totalFloors ?? null, yearBuilt: yearBuilt ?? null,
    documentType, direction,
  });
  const isSale = dealType === "sale" || dealType === "preSale";
  const salePrice = isSale ? (price || (enteredPricePerMeter && specs.area ? enteredPricePerMeter * specs.area : null)) || null : null;
  const finalFeatures = await keepCategoryFeatures(category.id, features as string[]);
  const actualRent = dealType === "rent" ? rentPrice ?? null : null;
  const actualMortgage = dealType === "rent" || dealType === "mortgage" ? mortgagePrice ?? null : null;
  const actualDailyPrice = dealType === "daily" ? dailyPrice ?? null : null;

  try {
    const [property] = await db.insert(properties).values({
      slug,
      title,
      description,
      categoryId,
      userId: propertyOwnerId,
      agencyId: selectedAgency?.id ?? null,
      provinceId: city.provinceId,
      cityId,
      address,
      lat: geo.value?.lat ?? null,
      lng: geo.value?.lng ?? null,
      price: salePrice,
      pricePerMeter: salePrice && specs.area ? Math.round(salePrice / specs.area) : null,
      rentPrice: actualRent,
      mortgagePrice: actualMortgage,
      dailyPrice: actualDailyPrice,
      ...specs,
      bookingCommissionRate: dealType === "daily" ? commissionRate ?? 10 : null,
      maxGuests: dealType === "daily" ? maxGuests ?? null : null,
      maxCars: dealType === "daily" ? maxCars ?? null : null,
      askGuestCount: dealType === "daily" ? Boolean(data.askGuestCount) : false,
      askCarCount: dealType === "daily" ? Boolean(data.askCarCount) : false,
      coverImage: resolvedCover,
      images: images.length ? images as string[] : [resolvedCover],
      videos: videos as string[],
      virtualTourUrl: allowVirtualTour ? virtualTourUrl as string | null : null,
      floorPlanUrl: floorPlanUrl as string | null,
      threeDModelUrl: threeDModelUrl as string | null,
      brochureUrl: brochureUrl as string | null,
      features: finalFeatures,
      hasTour: Boolean(allowVirtualTour && virtualTourUrl),
      status,
      publishedAt: status === "published" ? now : null,
      expiresAt: status === "draft" ? null : new Date(now.getTime() + durationDays * 86400000),
      manualPriceOverride: false,
      metaTitle: `${title} | املاک‌یاب`.slice(0, 240),
      metaDescription: richTextToPlainText(description).slice(0, 155),
      metaKeywords: `${category.name},${city.name},${area ? `${area} متر` : ""}`,
    }).returning({ id: properties.id, slug: properties.slug });

    return NextResponse.json({ ok: true, property }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false, error: "ثبت آگهی انجام نشد." }, { status: 500 });
  }
}
