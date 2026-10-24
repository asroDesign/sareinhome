import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { agencies, categories, cities, properties, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { richTextToPlainText, sanitizeRichHtml } from "@/lib/rich-html";

export const dynamic = "force-dynamic";

function optionalInteger(value: unknown, max = Number.MAX_SAFE_INTEGER): number | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isSafeInteger(number) || number < 0 || number > max) return undefined;
  return number;
}

function validMediaUrl(value: unknown) {
  if (typeof value !== "string" || value.length > 2000 || value.startsWith("//")) return false;
  if (/^\/api\/media\/[0-9a-f-]{36}$/i.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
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
  const area = optionalInteger(data.area, 2_147_483_647);
  const rooms = optionalInteger(data.rooms, 2_147_483_647);
  const maxGuests = optionalInteger(data.maxGuests, 2_147_483_647);
  const maxCars = optionalInteger(data.maxCars, 2_147_483_647);
  const price = optionalInteger(data.price);
  const rentPrice = optionalInteger(data.rentPrice);
  const mortgagePrice = optionalInteger(data.mortgagePrice);
  const dailyPrice = optionalInteger(data.dailyPrice);
  const status = typeof data.status === "string" ? data.status : "pending";

  if (title.length < 6 || title.length > 240) return NextResponse.json({ ok: false, error: "عنوان آگهی باید بین ۶ تا ۲۴۰ نویسه باشد." }, { status: 400 });
  if (richTextToPlainText(description).length < 20) return NextResponse.json({ ok: false, error: "توضیحات آگهی باید حداقل ۲۰ نویسه داشته باشد." }, { status: 400 });
  if (!categoryId || !cityId || categoryId === undefined || cityId === undefined) return NextResponse.json({ ok: false, error: "دسته‌بندی و شهر را انتخاب کنید." }, { status: 400 });
  if (agencyId === undefined || userId === undefined || [area, rooms, maxGuests, maxCars, price, rentPrice, mortgagePrice, dailyPrice].some((value) => value === undefined)) return NextResponse.json({ ok: false, error: "متراژ، تعداد یا قیمت واردشده معتبر نیست." }, { status: 400 });
  if (!["pending", "published", "draft"].includes(status)) return NextResponse.json({ ok: false, error: "وضعیت آگهی معتبر نیست." }, { status: 400 });

  const address = typeof data.address === "string" ? data.address.trim() : "";
  if (address.length > 2000) return NextResponse.json({ ok: false, error: "نشانی ملک بیش از حد مجاز است." }, { status: 400 });

  const coverImage = data.coverImage == null || data.coverImage === "" ? null : data.coverImage;
  const floorPlanUrl = data.floorPlanUrl == null || data.floorPlanUrl === "" ? null : data.floorPlanUrl;
  const images = data.images === undefined ? [] : data.images;
  if (coverImage !== null && !validMediaUrl(coverImage)) return NextResponse.json({ ok: false, error: "تصویر اصلی معتبر نیست." }, { status: 400 });
  if (floorPlanUrl !== null && !validMediaUrl(floorPlanUrl)) return NextResponse.json({ ok: false, error: "پلان ملک معتبر نیست." }, { status: 400 });
  if (!Array.isArray(images) || images.length > 12 || images.some((url) => !validMediaUrl(url))) return NextResponse.json({ ok: false, error: "گالری تصاویر معتبر نیست." }, { status: 400 });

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
  if (!propertyOwnerId) return NextResponse.json({ ok: false, error: "حساب مالک یا آژانسی با حساب مدیر متصل انتخاب کنید." }, { status: 400 });
  if (selectedAgency?.ownerId && userId && selectedAgency.ownerId !== userId) return NextResponse.json({ ok: false, error: "حساب مالک با آژانس انتخاب‌شده هم‌خوانی ندارد." }, { status: 400 });

  const now = new Date();
  const slug = (slugify(title).slice(0, 60) || "property") + "-" + randomUUID().slice(0, 8);
  const resolvedCover = coverImage as string | null ?? "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop";
  const dealType = category.dealType;
  const salePrice = dealType === "sale" || dealType === "preSale" ? price ?? null : null;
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
      address: address || null,
      price: salePrice,
      pricePerMeter: salePrice && area ? Math.round(salePrice / area) : null,
      rentPrice: actualRent,
      mortgagePrice: actualMortgage,
      dailyPrice: actualDailyPrice,
      area: area ?? null,
      rooms: rooms ?? null,
      bookingCommissionRate: dealType === "daily" ? 10 : null,
      maxGuests: dealType === "daily" ? maxGuests ?? null : null,
      maxCars: dealType === "daily" ? maxCars ?? null : null,
      askGuestCount: dealType === "daily" ? Boolean(data.askGuestCount) : false,
      askCarCount: dealType === "daily" ? Boolean(data.askCarCount) : false,
      coverImage: resolvedCover,
      images: images.length ? images as string[] : [resolvedCover],
      videos: [],
      floorPlanUrl: floorPlanUrl as string | null,
      features: [],
      status,
      publishedAt: status === "published" ? now : null,
      expiresAt: status === "draft" ? null : new Date(now.getTime() + 30 * 86400000),
      manualPriceOverride: false,
      metaTitle: title.slice(0, 240),
      metaDescription: richTextToPlainText(description).slice(0, 155),
      metaKeywords: category.name + "," + city.name,
    }).returning({ id: properties.id, slug: properties.slug });

    return NextResponse.json({ ok: true, property }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false, error: "ثبت آگهی انجام نشد." }, { status: 500 });
  }
}

