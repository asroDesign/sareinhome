import { isDemoMode } from "@/lib/demo";
import { db } from "@/db";
import {
  categories,
  cities,
  neighborhoods,
  provinces,
  packages,
  agencies,
  properties,
  faqs,
  reviews,
  users,
} from "@/db/schema";
import { sql } from "drizzle-orm";
import { CITY_NEIGHBORHOODS, IRAN_PROVINCES } from "@/lib/iranLocations";

const CATEGORIES = [
  // ─── Sale ────────────────────────────────────────────
  { slug: "sale-apartment", name: "فروش آپارتمان", dealType: "sale", icon: "Buildings2" },
  { slug: "sale-villa", name: "فروش ویلا", dealType: "sale", icon: "House2" },
  { slug: "sale-house", name: "فروش خانه ویلایی", dealType: "sale", icon: "House2" },
  { slug: "sale-penthouse", name: "فروش پنت‌هاوس", dealType: "sale", icon: "Buildings2" },
  { slug: "sale-duplex", name: "فروش دوبلکس", dealType: "sale", icon: "House2" },
  { slug: "old-house", name: "خانه کلنگی و بازسازی", dealType: "sale", icon: "House2" },
  { slug: "sale-land", name: "فروش زمین مسکونی", dealType: "sale", icon: "LandPlot" },
  { slug: "sale-land-commercial", name: "فروش زمین تجاری", dealType: "sale", icon: "LandPlot" },
  { slug: "sale-garden", name: "فروش باغ و باغچه", dealType: "sale", icon: "LandPlot" },
  { slug: "sale-farm", name: "فروش زمین کشاورزی", dealType: "sale", icon: "LandPlot" },
  { slug: "sale-shop", name: "فروش مغازه", dealType: "sale", icon: "Building2" },
  { slug: "sale-office", name: "فروش دفتر اداری", dealType: "sale", icon: "Building2" },
  { slug: "sale-industrial", name: "فروش کارگاه و صنعتی", dealType: "sale", icon: "Building2" },
  { slug: "sale-warehouse", name: "فروش انبار", dealType: "sale", icon: "Box1" },
  { slug: "sale-parking", name: "فروش پارکینگ", dealType: "sale", icon: "Car" },
  { slug: "sale-hotel", name: "فروش هتل و مهمانپذیر", dealType: "sale", icon: "Building2" },
  { slug: "sale-clinic", name: "فروش کلینیک و مطب", dealType: "sale", icon: "Building2" },
  { slug: "pre-sale", name: "پیش‌فروش پروژه‌های ساخت", dealType: "preSale", icon: "Building2" },

  // ─── Rent (monthly + deposit) ────────────────────────
  { slug: "rent-apartment", name: "اجاره آپارتمان", dealType: "rent", icon: "House2" },
  { slug: "rent-villa", name: "اجاره ویلا", dealType: "rent", icon: "House2" },
  { slug: "rent-house", name: "اجاره خانه ویلایی", dealType: "rent", icon: "House2" },
  { slug: "rent-shop", name: "اجاره مغازه", dealType: "rent", icon: "Building2" },
  { slug: "rent-office", name: "اجاره دفتر کار", dealType: "rent", icon: "Building2" },
  { slug: "rent-industrial", name: "اجاره کارگاه/کارخانه", dealType: "rent", icon: "Building2" },
  { slug: "rent-warehouse", name: "اجاره انبار", dealType: "rent", icon: "Box1" },

  // ─── Full Mortgage ───────────────────────────────────
  { slug: "mortgage-apartment", name: "رهن کامل آپارتمان", dealType: "mortgage", icon: "House2" },
  { slug: "mortgage-villa", name: "رهن کامل ویلا", dealType: "mortgage", icon: "House2" },
  { slug: "mortgage-office", name: "رهن کامل دفتر", dealType: "mortgage", icon: "Building2" },

  // ─── Daily rental ────────────────────────────────────
  { slug: "daily-villa", name: "اجاره روزانه ویلا", dealType: "daily", icon: "House2" },
  { slug: "daily-suite", name: "اجاره روزانه سوئیت / آپارتمان", dealType: "daily", icon: "BedDouble" },
  { slug: "daily-ecolodge", name: "اقامتگاه بومگردی", dealType: "daily", icon: "House2" },
  { slug: "daily-hotel", name: "اقامت در هتل و مهمانسرا", dealType: "daily", icon: "Building2" },
];

// Build province/city lists from the shared iran-locations dataset.
const PROVINCES = IRAN_PROVINCES.map((p) => ({ slug: p.slug, name: p.name }));

const CITIES: Record<string, { slug: string; name: string; lat: number; lng: number }[]> =
  Object.fromEntries(IRAN_PROVINCES.map((p) => [p.slug, p.cities]));

const NEIGHBORHOODS = CITY_NEIGHBORHOODS;

const PACKAGES = [
  {
    slug: "free",
    name: "پکیج رایگان",
    description: "برای ثبت یک آگهی ساده، بدون امکانات ویژه.",
    price: 0,
    taxPercent: 0,
    discountPercent: 0,
    durationDays: 30,
    maxListings: 1,
    maxImages: 4,
    maxVideos: 0,
    priorityBoost: 0,
  },
  {
    slug: "gold",
    name: "پکیج طلایی",
    description: "مناسب مشاوران املاک با امکانات نردبان و نمایش ویژه.",
    price: 4_900_000,
    taxPercent: 9,
    discountPercent: 15,
    durationDays: 60,
    maxListings: 20,
    maxImages: 15,
    maxVideos: 3,
    allowFeatured: true,
    allowUrgent: true,
    allowLadder: true,
    allowColored: true,
    priorityBoost: 5,
  },
  {
    slug: "enterprise",
    name: "پکیج آژانس (Enterprise)",
    description: "پروفایل اختصاصی، تور مجازی، اسلایدر صفحه اول و امکانات نامحدود.",
    price: 19_800_000,
    taxPercent: 9,
    discountPercent: 25,
    durationDays: 180,
    maxListings: 500,
    maxImages: 30,
    maxVideos: 10,
    allowVirtualTour: true,
    allow3dFile: true,
    allowFeatured: true,
    allowUrgent: true,
    allowLadder: true,
    allowColored: true,
    allowHomeFeature: true,
    allowSlider: true,
    priorityBoost: 10,
  },
];

const AGENCIES: Array<{
  slug: string;
  name: string;
  logoUrl: string;
  coverUrl: string;
  about: string;
  phone: string;
  address: string;
  city: string;
  province: string;
  workingHours: string;
  lat: number;
  lng: number;
  rating: number;
  reviewsCount: number;
  listingsCount: number;
  social: Record<string, string>;
}> = [
  {
    slug: "amlak-tehran-pro",
    name: "آژانس املاک تهران پرو",
    logoUrl: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=200&auto=format",
    coverUrl:
      "https://images.unsplash.com/photo-1497366216548-37526070297c?w=1600&auto=format&fit=crop",
    about: "با بیش از ۱۵ سال سابقه در حوزه خرید، فروش و اجاره ملک در بهترین مناطق تهران.",
    phone: "02122334455",
    address: "تهران، ولنجک، خیابان شهید عربی",
    city: "تهران",
    province: "تهران",
    workingHours: "شنبه تا پنج‌شنبه ۹ تا ۲۰",
    lat: 35.8087,
    lng: 51.4022,
    rating: 4.8,
    reviewsCount: 214,
    listingsCount: 132,
    social: { telegram: "@tehranpro", instagram: "@tehranpro" },
  },
  {
    slug: "villa-shomal",
    name: "املاک ویلا شمال",
    logoUrl: "https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=200&auto=format",
    coverUrl:
      "https://images.unsplash.com/photo-1449844908441-8829872d2607?w=1600&auto=format&fit=crop",
    about: "متخصص فروش و اجاره روزانه ویلا در مناطق ساحلی و جنگلی شمال کشور.",
    phone: "01133445566",
    address: "رامسر، خط دریا",
    city: "رامسر",
    province: "مازندران",
    workingHours: "همه روزه ۸ تا ۲۲",
    lat: 36.9052,
    lng: 50.6584,
    rating: 4.6,
    reviewsCount: 156,
    listingsCount: 87,
    social: { instagram: "@villashomal", whatsapp: "+989121234567" },
  },
  {
    slug: "esfahan-royal",
    name: "املاک رویال اصفهان",
    logoUrl: "https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?w=200&auto=format",
    coverUrl:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1600&auto=format&fit=crop",
    about: "همراه شما در خرید و فروش املاک لوکس اصفهان.",
    phone: "03133221100",
    address: "اصفهان، خیابان چهارباغ",
    city: "اصفهان",
    province: "اصفهان",
    workingHours: "شنبه تا چهارشنبه ۹ تا ۱۹",
    lat: 32.6539,
    lng: 51.666,
    rating: 4.7,
    reviewsCount: 98,
    listingsCount: 64,
    social: { telegram: "@royalesf" },
  },
];

const IMG = [
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1449844908441-8829872d2607?w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1494526585095-c41746248156?w=1200&auto=format&fit=crop",
];

const TITLES = [
  "آپارتمان لوکس با ویو باز",
  "ویلا استخردار سوپر لوکس",
  "واحد نوساز کلید نخورده",
  "آپارتمان خانواده‌پسند تک‌واحدی",
  "ویلا جنگلی با محوطه‌سازی حرفه‌ای",
  "پنت‌هاوس رویایی با ویو ابدی",
  "دفتر کار مدرن در برج تجاری",
  "مغازه پرتردد در بازار مرکزی",
  "زمین مسکونی با سند تک‌برگ",
  "خانه ویلایی بازسازی شده",
];

const FEATURES_POOL = [
  "elevator",
  "parking",
  "storage",
  "balcony",
  "pool",
  "sauna",
  "gym",
  "security",
  "cctv",
  "masterRoom",
  "ac",
  "furnished",
  "view",
  "tour",
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function pickSome<T>(arr: T[], n: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}
function rng(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Returns true only if the `categories` table exists AND has at least one row. */
export async function isSeeded(): Promise<boolean> {
  // First check the table exists — avoids a "relation does not exist" error
  // when the schema hasn't been pushed yet on a fresh clone.
  const exists = await db.execute<{ exists: boolean }>(sql`
    select exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = 'categories'
    ) as exists
  `);
  if (!exists.rows[0]?.exists) return false;

  const rows = await db.execute(sql`select count(*)::int as c from categories`);
  const c = (rows.rows[0] as { c: number } | undefined)?.c ?? 0;
  return c > 0;
}

/** Returns true if the core schema (a few critical tables) has been pushed. */
export async function isSchemaReady(): Promise<boolean> {
  try {
    const r = await db.execute<{ ok: boolean }>(sql`
      select (
        (select count(*)::int from information_schema.tables where table_schema = 'public' and table_name in ('categories','properties','users','agencies','settings')) = 5
      ) as ok
    `);
    return !!r.rows[0]?.ok;
  } catch {
    return false;
  }
}

export async function seedAll(): Promise<{ inserted: boolean; propertyCount: number; skipped?: string }> {
  if (!isDemoMode()) return { inserted: false, propertyCount: 0, skipped: "demo-disabled" };
  // If the schema isn't in the DB yet (fresh clone / first run), don't crash —
  // return a friendly message so the caller can render a helpful setup screen.
  if (!(await isSchemaReady())) {
    return { inserted: false, propertyCount: 0, skipped: "schema-missing" };
  }

  if (await isSeeded()) {
    const rows = await db.execute(sql`select count(*)::int as c from properties`);
    return { inserted: false, propertyCount: (rows.rows[0] as { c: number }).c };
  }

  // Categories
  const cats = await db.insert(categories).values(CATEGORIES).returning();

  // Locations
  const provRows = await db.insert(provinces).values(PROVINCES).returning();
  const provBySlug = new Map(provRows.map((p) => [p.slug, p]));

  const allCities: { slug: string; name: string; provinceId: number }[] = [];
  for (const p of PROVINCES) {
    const prov = provBySlug.get(p.slug)!;
    for (const city of CITIES[p.slug] ?? []) {
      allCities.push({ ...city, provinceId: prov.id });
    }
  }
  const cityRows = await db.insert(cities).values(allCities).returning();
  const cityBySlug = new Map(cityRows.map((c) => [c.slug, c]));

  const allNeighborhoods: { slug: string; name: string; cityId: number; avgPrice: number }[] = [];
  // Named neighborhoods
  for (const citySlug of Object.keys(NEIGHBORHOODS)) {
    const city = cityBySlug.get(citySlug);
    if (!city) continue;
    for (const n of NEIGHBORHOODS[citySlug]) {
      allNeighborhoods.push({
        slug: `${citySlug}-${n.replace(/\s+/g, "-")}`,
        name: n,
        cityId: city.id,
        avgPrice: rng(30_000_000, 250_000_000),
      });
    }
  }
  // For any city without named neighborhoods, synthesize a default one so no city is empty
  for (const c of cityRows) {
    if (!Object.prototype.hasOwnProperty.call(NEIGHBORHOODS, c.slug)) {
      allNeighborhoods.push({
        slug: `${c.slug}-center`,
        name: "مرکز شهر",
        cityId: c.id,
        avgPrice: rng(15_000_000, 100_000_000),
      });
    }
  }
  const neighRows = await db.insert(neighborhoods).values(allNeighborhoods).returning();

  // Packages
  await db.insert(packages).values(PACKAGES);

  // Demo users
  const userRows = await db
    .insert(users)
    .values([
      { name: "علی محمدی", phone: "09121234567", role: "user" },
      { name: "سارا احمدی", phone: "09122345678", role: "user" },
      { name: "مدیر آژانس تهران پرو", phone: "09123456789", role: "agency" },
      { name: "مدیر کل", phone: "09120000000", role: "admin", isVerified: true },
    ])
    .returning();

  // Agencies
  const agencyRows = await db
    .insert(agencies)
    .values(
      AGENCIES.map((a, i) => ({ ...a, ownerId: userRows[Math.min(i + 2, userRows.length - 1)].id }))
    )
    .returning();

  // Build a coordinate lookup for cities using the shared iran-locations dataset
  const cityCoords = new Map<string, { lat: number; lng: number }>();
  for (const p of PROVINCES) {
    for (const c of CITIES[p.slug] ?? []) {
      cityCoords.set(c.slug, { lat: c.lat, lng: c.lng });
    }
  }

  // Properties: generate ~120 across all provinces
  const propertyValues: (typeof properties.$inferInsert)[] = [];
  for (let i = 0; i < 120; i++) {
    const cat = pick(cats);
    const neigh = pick(neighRows);
    const city = cityRows.find((c) => c.id === neigh.cityId)!;
    const province = provRows.find((p) => p.id === city.provinceId)!;
    const agency = pick(agencyRows);
    const area = rng(60, 320);
    const rooms = rng(1, 5);
    const pricePer = neigh.avgPrice ?? 60_000_000;
    const isDaily = cat.dealType === "daily";
    const isRent = cat.dealType === "rent";
    const isMortgage = cat.dealType === "mortgage";
    const title = `${pick(TITLES)} در ${neigh.name} ${city.name}`;
    const coord = cityCoords.get(city.slug) ?? { lat: 32.4279, lng: 53.688 };
    const publishedAt = new Date(Date.now() - rng(0, 45) * 86400000);

    propertyValues.push({
      slug: `p-${i + 1}-${cat.slug}-${city.slug}`,
      title,
      description: `این ملک ${area} متری با ${rooms} خواب در منطقه ${neigh.name} ${city.name} با تمامی امکانات رفاهی، دسترسی به مترو، مدارس و مراکز خرید عرضه می‌گردد. مناسب سرمایه‌گذاری و سکونت. جهت هماهنگی بازدید تماس بگیرید.`,
      categoryId: cat.id,
      agencyId: agency.id,
      userId: userRows[rng(0, userRows.length - 1)].id,
      provinceId: province.id,
      cityId: city.id,
      neighborhoodId: neigh.id,
      address: `${city.name}، ${neigh.name}، خیابان اصلی`,
      lat: coord.lat + (Math.random() * 0.06 - 0.03),
      lng: coord.lng + (Math.random() * 0.06 - 0.03),
      price: cat.dealType === "sale" || cat.dealType === "preSale" ? pricePer * area : null,
      pricePerMeter: pricePer,
      rentPrice: isRent ? rng(8, 80) * 1_000_000 : null,
      mortgagePrice: isMortgage ? rng(300, 2000) * 1_000_000 : isRent ? rng(100, 800) * 1_000_000 : null,
      dailyPrice: isDaily ? rng(1, 25) * 1_000_000 : null,
      bookingCommissionRate: isDaily ? pick([8, 10, 12, 15]) : null,
      area,
      landArea: cat.slug === "sale-land" || cat.slug === "sale-villa" ? area * rng(1, 3) : null,
      rooms,
      bathrooms: rng(1, 3),
      floor: rng(0, 20),
      totalFloors: rng(3, 25),
      yearBuilt: rng(1385, 1403),
      documentType: pick(["تک برگ", "شش دانگ", "قولنامه‌ای"]),
      direction: pick(["شمالی", "جنوبی", "دو نبش"]),
      features: pickSome(FEATURES_POOL, rng(4, 10)),
      coverImage: IMG[i % IMG.length],
      images: pickSome(IMG, 5),
      isFeatured: Math.random() > 0.75,
      isUrgent: Math.random() > 0.85,
      isVerified: Math.random() > 0.4,
      isLadder: Math.random() > 0.7,
      hasTour: Math.random() > 0.7,
      status: "published",
      views: rng(50, 5000),
      favoritesCount: rng(0, 300),
      publishedAt,
      // Keep generated demo listings active long enough to be visible after seeding.
      expiresAt: new Date(Date.now() + 90 * 86400000),
      metaTitle: `${title} | املاک‌یاب`,
      metaDescription: `آگهی ${cat.name} به متراژ ${area} متر با ${rooms} خواب در ${neigh.name} ${city.name}.`,
      metaKeywords: `${cat.name},${city.name},${neigh.name},${area} متر`,
    });
  }
  await db.insert(properties).values(propertyValues);

  // FAQs
  await db.insert(faqs).values([
    {
      question: "چگونه در املاک‌یاب آگهی ثبت کنم؟",
      answer:
        "پس از ورود به پنل کاربری، از طریق دکمه «ثبت آگهی» می‌توانید فرم آگهی خود را کامل کرده و پس از تایید مدیر منتشر کنید.",
      sortOrder: 1,
    },
    {
      question: "آیا ثبت آگهی رایگان است؟",
      answer: "بله، پکیج پایه رایگان بوده و برای امکانات ویژه مانند نردبان و نمایش فوری، پکیج‌های ویژه در دسترس است.",
      sortOrder: 2,
    },
    {
      question: "چه تضمینی برای صحت آگهی‌ها وجود دارد؟",
      answer: "آگهی‌های دارای نشان «تایید شده» توسط کارشناسان ما بازدید یا بررسی مدارک شده‌اند.",
      sortOrder: 3,
    },
    {
      question: "درگاه پرداخت چیست؟",
      answer: "پرداخت‌ها از طریق درگاه امن زرین‌پال با پشتیبانی کامل انجام می‌شود.",
      sortOrder: 4,
    },
  ]);

  // Reviews for agencies
  const reviewValues: (typeof reviews.$inferInsert)[] = [];
  for (const a of agencyRows) {
    for (let i = 0; i < 3; i++) {
      reviewValues.push({
        agencyId: a.id,
        authorName: pick(["حسین رضایی", "مریم صادقی", "امیر حسینی", "فاطمه کریمی"]),
        rating: rng(4, 5),
        comment: pick([
          "برخورد بسیار حرفه‌ای و صادقانه. کاملاً راضی هستم.",
          "بازدید سریع، مشاوره دقیق و پیگیری عالی.",
          "بهترین آژانس منطقه، حتماً پیشنهاد می‌کنم.",
        ]),
      });
    }
  }
  await db.insert(reviews).values(reviewValues);

  const rows = await db.execute(sql`select count(*)::int as c from properties`);
  return { inserted: true, propertyCount: (rows.rows[0] as { c: number }).c };
}
