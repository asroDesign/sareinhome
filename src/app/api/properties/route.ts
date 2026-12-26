import { NextResponse } from "next/server";
import { db } from "@/db";
import { agencies, categories, cities, packages as pkgTbl, properties } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { slugify } from "@/lib/format";
import { filterText, getBannedWords } from "@/lib/extraSeed";
import { getSessionUser } from "@/lib/auth";
import { hostCanOperate } from "@/lib/host-access";
import { aparatEmbedUrl } from "@/lib/rich-content";
import { richTextToPlainText, sanitizeRichHtml } from "@/lib/rich-html";
import { applyCategoryFields } from "@/lib/category-profile";
import { keepCategoryFeatures } from "@/lib/category-features";
import { GEO_ERROR, parseGeoPoint } from "@/lib/geo";

export const dynamic = "force-dynamic";

type SubmitPayload = {
  categoryId?: number;
  cityId?: number;
  agencyId?: number | null;
  userId?: number | null;
  packageId?: number;
  title?: string;
  description?: string;
  address?: string;
  lat?: number | string | null;
  lng?: number | string | null;
  area?: number;
  landArea?: number;
  rooms?: number;
  bathrooms?: number;
  floor?: number;
  totalFloors?: number;
  yearBuilt?: number;
  documentType?: string;
  direction?: string;
  price?: number;
  pricePerMeter?: number;
  rentPrice?: number;
  mortgagePrice?: number;
  dailyPrice?: number;
  bookingCommissionRate?: number;
  maxGuests?: number;
  maxCars?: number;
  askGuestCount?: boolean;
  askCarCount?: boolean;
  features?: string[];
  ownerName?: string;
  ownerPhone?: string;
  coverImage?: string;
  images?: string[];
  videos?: string[];
  virtualTourUrl?: string;
  floorPlanUrl?: string;
  threeDModelUrl?: string;
  brochureUrl?: string;
};

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "برای ثبت آگهی وارد شوید" }, { status: 401 });

  const raw = (await req.json().catch(() => null)) as SubmitPayload | null;
  if (!raw) return NextResponse.json({ ok: false, error: "درخواست نامعتبر" }, { status: 400 });

  const title = (raw.title ?? "").trim();
  const description = sanitizeRichHtml((raw.description ?? "").trim());
  if (title.length < 6) return NextResponse.json({ ok: false, error: "عنوان بسیار کوتاه است." }, { status: 400 });
  if (richTextToPlainText(description).length < 20) return NextResponse.json({ ok: false, error: "توضیحات باید حداقل ۲۰ کاراکتر باشد." }, { status: 400 });

  // Dynamic banned-words filter (loaded from banned_words table)
  const banned = await getBannedWords("listing");
  const { hits: titleHits } = filterText(title, banned);
  const { hits: bodyHits } = filterText(richTextToPlainText(description), banned);
  if (titleHits.length > 0 || bodyHits.length > 0) {
    return NextResponse.json(
      { ok: false, error: `متن شامل کلمات ممنوعه است: ${[...titleHits, ...bodyHits].join("، ")}` },
      { status: 400 }
    );
  }

  const [cat] = await db.select().from(categories).where(eq(categories.id, raw.categoryId ?? 0)).limit(1);
  const [city] = await db.select().from(cities).where(eq(cities.id, raw.cityId ?? 0)).limit(1);
  if (!cat || !city) return NextResponse.json({ ok: false, error: "دسته‌بندی یا شهر نامعتبر." }, { status: 400 });
  if (user.role === "host" && cat.dealType === "daily" && !(await hostCanOperate(user.id))) return NextResponse.json({ ok: false, error: "برای ثبت اقامتگاه روزانه ابتدا احراز هویت میزبان را تکمیل و از مدیر تأیید بگیرید." }, { status: 403 });

  // ─── Agency ownership + subscription check ────────────────────
  let effectiveAgencyId: number | null = null;
  if (raw.agencyId) {
    const [agency] = await db.select().from(agencies).where(eq(agencies.id, raw.agencyId)).limit(1);
    if (!agency) return NextResponse.json({ ok: false, error: "آژانس پیدا نشد" }, { status: 404 });
    if (user.role !== "admin" && agency.ownerId !== user.id) {
      return NextResponse.json({ ok: false, error: "شما مالک این آژانس نیستید" }, { status: 403 });
    }
    const subActive = agency.subscriptionActive && (!agency.subscriptionExpiresAt || new Date(agency.subscriptionExpiresAt) > new Date());
    if (!subActive && user.role !== "admin") {
      return NextResponse.json({ ok: false, error: "اشتراک آژانس فعال نیست. لطفاً پکیج تهیه کرده و منتظر تایید مدیر باشید." }, { status: 402 });
    }
    effectiveAgencyId = agency.id;
  } else if (user.role === "agency") {
    return NextResponse.json({ ok: false, error: "کاربران آژانس باید آگهی را برای آژانس خود ثبت کنند" }, { status: 400 });
  }

  // Category paid/subscription enforcement
  if (cat.requiresPackage && !raw.packageId && !effectiveAgencyId) {
    return NextResponse.json({ ok: false, error: `برای ثبت آگهی در «${cat.name}» تهیه پکیج الزامی است` }, { status: 402 });
  }

  // Load package to determine media limits + duration
  let durationDays = 30;
  let maxImages = 5;
  let maxVideos = 0;
  let allowVirtualTour = false;
  if (raw.packageId) {
    const [pkg] = await db.select().from(pkgTbl).where(eq(pkgTbl.id, raw.packageId)).limit(1);
    if (pkg) {
      durationDays = pkg.durationDays;
      maxImages = pkg.maxImages;
      maxVideos = pkg.maxVideos;
      allowVirtualTour = pkg.allowVirtualTour;
    }
  }

  const validMediaUrl = (value: unknown) => {
    if (typeof value !== "string" || value.length > 2000 || value.startsWith("//")) return false;
    if (/^\/api\/media\/[0-9a-f-]{36}$/i.test(value)) return true;
    try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; }
  };
  if (raw.coverImage && !validMediaUrl(raw.coverImage)) return NextResponse.json({ ok: false, error: "تصویر اصلی آگهی معتبر نیست." }, { status: 400 });
  if (raw.floorPlanUrl && !validMediaUrl(raw.floorPlanUrl)) return NextResponse.json({ ok: false, error: "تصویر پلان معتبر نیست." }, { status: 400 });
  if (raw.images !== undefined && (!Array.isArray(raw.images) || raw.images.length > maxImages || raw.images.some((url) => !validMediaUrl(url)))) return NextResponse.json({ ok: false, error: "گالری تصاویر از نظر تعداد یا نشانی فایل معتبر نیست." }, { status: 400 });
  if (raw.videos !== undefined && (!Array.isArray(raw.videos) || raw.videos.length > maxVideos || raw.videos.some((url) => !validMediaUrl(url) || (url.includes("aparat.com") && !aparatEmbedUrl(url))))) return NextResponse.json({ ok: false, error: "ویدیوها از نظر تعداد یا پیوند معتبر نیستند." }, { status: 400 });

  // Compute suggested price from similar listings (same category + city ± 20% area)
  let suggestedPrice: number | null = null;
  let suggestedPricePerMeter: number | null = null;
  if (raw.area && (cat.dealType === "sale" || cat.dealType === "preSale")) {
    const areaLow = Math.round(raw.area * 0.8);
    const areaHigh = Math.round(raw.area * 1.2);
    const [row] = await db.execute<{ avg_per_meter: number | null }>(sql`
      select avg(price_per_meter)::bigint::int as avg_per_meter
      from properties
      where category_id = ${cat.id}
        and city_id = ${city.id}
        and status = 'published'
        and price_per_meter is not null
        and area between ${areaLow} and ${areaHigh}
    `).then((r) => r.rows);
    if (row?.avg_per_meter) {
      suggestedPricePerMeter = row.avg_per_meter;
      suggestedPrice = row.avg_per_meter * raw.area;
    }
  }

  // Spec fields that do not apply to this category are stored as null.
  const specs = applyCategoryFields(cat.slug, {
    area: raw.area ?? null,
    landArea: raw.landArea ?? null,
    rooms: raw.rooms ?? null,
    bathrooms: raw.bathrooms ?? null,
    floor: raw.floor ?? null,
    totalFloors: raw.totalFloors ?? null,
    yearBuilt: raw.yearBuilt ?? null,
    documentType: raw.documentType ?? null,
    direction: raw.direction ?? null,
  });
  // Sale price: either the total or the per-meter price (the other one is derived).
  const isSale = cat.dealType === "sale" || cat.dealType === "preSale";
  const salePrice = isSale
    ? Number(raw.price) || (Number(raw.pricePerMeter) && specs.area ? Math.round(Number(raw.pricePerMeter) * specs.area) : 0)
    : 0;
  const pricePerMeter = salePrice && specs.area ? Math.round(salePrice / specs.area) : null;
  const features = await keepCategoryFeatures(cat.id, raw.features ?? []);

  const geo = parseGeoPoint(raw.lat, raw.lng);
  if (!geo.ok) return NextResponse.json({ ok: false, error: GEO_ERROR }, { status: 400 });

  const slug = `${slugify(title).slice(0, 60)}-${Date.now().toString(36)}`;
  const now = new Date();
  const expiresAt = new Date(+now + durationDays * 86400000);

  const inserted = await db
    .insert(properties)
    .values({
      slug,
      title,
      description,
      categoryId: cat.id,
      cityId: city.id,
      provinceId: city.provinceId,
      agencyId: effectiveAgencyId,
      userId: user.id,
      address: raw.address ?? null,
      lat: geo.value?.lat ?? null,
      lng: geo.value?.lng ?? null,
      ...specs,
      price: salePrice || null,
      pricePerMeter,
      rentPrice: raw.rentPrice || null,
      mortgagePrice: raw.mortgagePrice || null,
      dailyPrice: raw.dailyPrice || null,
      bookingCommissionRate: cat.dealType === "daily" ? raw.bookingCommissionRate ?? 10 : null,
      maxGuests: cat.dealType === "daily" ? raw.maxGuests ?? null : null,
      maxCars: cat.dealType === "daily" ? raw.maxCars ?? null : null,
      askGuestCount: cat.dealType === "daily" ? raw.askGuestCount ?? true : false,
      askCarCount: cat.dealType === "daily" ? raw.askCarCount ?? false : false,
      features,
      coverImage:
        raw.coverImage ??
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop",
      images: (raw.images && raw.images.length > 0 ? raw.images : [
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop",
      ]).slice(0, Math.max(1, maxImages)),
      videos: (raw.videos ?? []).slice(0, maxVideos),
      virtualTourUrl: allowVirtualTour ? raw.virtualTourUrl ?? null : null,
      floorPlanUrl: raw.floorPlanUrl ?? null,
      threeDModelUrl: raw.threeDModelUrl ?? null,
      brochureUrl: raw.brochureUrl ?? null,
      hasTour: Boolean(allowVirtualTour && raw.virtualTourUrl),
      status: "pending",
      publishedAt: now,
      expiresAt,
      suggestedPrice,
      suggestedPricePerMeter,
      manualPriceOverride: false,
      metaTitle: `${title} | املاک‌یاب`,
      metaDescription: richTextToPlainText(description).slice(0, 155),
      metaKeywords: `${cat.name},${city.name},${raw.area ? raw.area + " متر" : ""}`,
    })
    .returning({ id: properties.id, slug: properties.slug });

  return NextResponse.json({
    ok: true,
    ...inserted[0],
    suggestedPrice,
    suggestedPricePerMeter,
    expiresAt,
  });
}

// GET ?similar=1&categoryId=&cityId=&area= — suggested-price endpoint (used by dashboard/admin)
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get("similar") !== "1") {
    return NextResponse.json({ ok: false, error: "پارامتر نامعتبر" }, { status: 400 });
  }
  const categoryId = Number(url.searchParams.get("categoryId") ?? 0);
  const cityId = Number(url.searchParams.get("cityId") ?? 0);
  const area = Number(url.searchParams.get("area") ?? 0);
  const ignoreId = Number(url.searchParams.get("ignoreId") ?? 0);
  if (!categoryId || !cityId || !area) {
    return NextResponse.json({ ok: false, error: "پارامترهای ناقص" }, { status: 400 });
  }
  const areaLow = Math.round(area * 0.8);
  const areaHigh = Math.round(area * 1.2);
  const [row] = await db.execute<{ avg: number | null; min: number | null; max: number | null; samples: number }>(sql`
    select
      avg(price_per_meter)::bigint::int as avg,
      min(price_per_meter)::bigint::int as min,
      max(price_per_meter)::bigint::int as max,
      count(*)::int as samples
    from properties
    where category_id = ${categoryId}
      and city_id = ${cityId}
      and status = 'published'
      and price_per_meter is not null
      and area between ${areaLow} and ${areaHigh}
      ${ignoreId ? sql`and id <> ${ignoreId}` : sql``}
  `).then((r) => r.rows);
  return NextResponse.json({
    ok: true,
    avgPerMeter: row?.avg ?? null,
    minPerMeter: row?.min ?? null,
    maxPerMeter: row?.max ?? null,
    samples: row?.samples ?? 0,
    suggestedTotal: row?.avg ? row.avg * area : null,
  });
}

