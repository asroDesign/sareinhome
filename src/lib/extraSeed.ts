import { isDemoMode } from "@/lib/demo";
import { db } from "@/db";
import {
  bannedWords,
  blogCategories,
  blogPosts,
  categories,
  categoryFeatures,
  chatConversations,
  chatMessages,
  discountCodes,
  featureDefinitions,
  homeBlocks,
  neighborhoods,
  priceEstimatorConfig,
  priceHistory,
  properties,
  settings,
  smsTemplates,
  tickets,
  ticketMessages,
  users,
} from "@/db/schema";
import { sql, eq, and, lt, inArray } from "drizzle-orm";
import { FEATURE_GROUPS, FEATURE_LABELS } from "@/lib/constants";
import { gregorianToJalali } from "@/lib/jalali";

const BANNED = [
  "کلاهبردار",
  "دلال",
  "تقلبی",
  "چرت",
  "احمق",
  "لعنتی",
  "بدبخت",
  "بی‌شعور",
  "کثافت",
];

const DISCOUNTS = [
  { code: "WELCOME10", kind: "percent", amount: 10, usageLimit: 500, isActive: true },
  { code: "FIRST20", kind: "percent", amount: 20, usageLimit: 100, minPurchase: 3_000_000, maxDiscount: 2_000_000, isActive: true },
  { code: "GOLD500K", kind: "fixed", amount: 500_000, usageLimit: 50, isActive: true },
];

const TICKETS = [
  { subject: "تمدید پکیج طلایی", category: "billing", body: "درخواست تمدید پکیج طلایی خود را دارم." },
  { subject: "مشکل در آپلود عکس", category: "technical", body: "هنگام آپلود عکس خطا می‌گیرم." },
  { subject: "پیشنهاد بهبود سایت", category: "other", body: "بهتر است فیلتر متراژ چند گزینه‌ای شود." },
];

export async function extraSeed() {
  if (!isDemoMode()) return;
  // Guard: skip everything if the core schema hasn't been created yet.
  const tableExists = await db.execute<{ exists: boolean }>(sql`
    select exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = 'banned_words'
    ) as exists
  `);
  if (!tableExists.rows[0]?.exists) return;

  // Banned words
  const bw = await db.execute<{ c: number }>(sql`select count(*)::int as c from banned_words`);
  if ((bw.rows[0]?.c ?? 0) === 0) {
    await db.insert(bannedWords).values(BANNED.map((w) => ({ word: w, scope: "all" as const })));
  }

  // Feature definitions (from FEATURE_GROUPS in constants)
  const fd = await db.execute<{ c: number }>(sql`select count(*)::int as c from feature_definitions`);
  if ((fd.rows[0]?.c ?? 0) === 0) {
    const rows: (typeof featureDefinitions.$inferInsert)[] = [];
    let order = 0;
    for (const g of FEATURE_GROUPS) {
      for (const k of g.keys) {
        rows.push({ key: k, label: FEATURE_LABELS[k] ?? k, groupName: g.title, sortOrder: order++ });
      }
    }
    if (rows.length > 0) await db.insert(featureDefinitions).values(rows);

    // Attach all features to all categories by default (admins can trim later)
    const cats = await db.select({ id: categories.id }).from(categories);
    const feats = await db.select({ id: featureDefinitions.id }).from(featureDefinitions);
    const links: (typeof categoryFeatures.$inferInsert)[] = [];
    for (const c of cats) for (const f of feats) links.push({ categoryId: c.id, featureId: f.id });
    if (links.length > 0) await db.insert(categoryFeatures).values(links).onConflictDoNothing();
  }

  // Home builder blocks
  const hb = await db.execute<{ c: number }>(sql`select count(*)::int as c from home_blocks`);
  if ((hb.rows[0]?.c ?? 0) === 0) {
    await db.insert(homeBlocks).values([
      { kind: "hero", title: "خانه‌ی رویایی‌ات را در املاک‌یاب پیدا کن", subtitle: "جامع‌ترین سامانه آگهی خرید، فروش، رهن، اجاره و رزرو روزانه املاک با جستجوی هوشمند، نقشه، قیمت‌گذاری آنلاین و آژانس‌های تایید شده.", props: { showSearch: true, showStats: true }, sortOrder: 10, isActive: true },
      { kind: "category-grid", title: "جستجو بر اساس دسته‌بندی", subtitle: "سریع‌ترین راه رسیدن به ملک ایده‌آل", props: { limit: 12 }, sortOrder: 20, isActive: true },
      { kind: "featured-list", title: "آگهی‌های ویژه", subtitle: "منتخب برترین املاک تایید شده", props: { limit: 8 }, sortOrder: 30, isActive: true },
      { kind: "cta", props: { tiles: [
        { color: "from-indigo-500 to-purple-600", icon: "Map1", title: "نقشه هوشمند املاک", desc: "جستجوی روی نقشه، فیلتر روی محدوده و نمایش خوشه‌ای", href: "/map" },
        { color: "from-amber-500 to-orange-600", icon: "Chart", title: "تخمین قیمت ملک", desc: "محاسبه آنلاین قیمت با در نظر گرفتن ضرایب منطقه", href: "/tools/price-estimator" },
        { color: "from-rose-500 to-pink-600", icon: "Calculator", title: "محاسبه کمیسیون", desc: "فرمول رسمی کمیسیون خرید، اجاره و پیش‌فروش", href: "/tools/commission" },
      ]}, sortOrder: 40, isActive: true },
      { kind: "latest-list", title: "جدیدترین آگهی‌ها", subtitle: "آخرین املاک ثبت شده در سامانه", props: { limit: 8 }, sortOrder: 50, isActive: true },
      { kind: "why", title: "چرا املاک‌یاب؟", subtitle: "یک تجربه کاملاً حرفه‌ای و امن", props: {}, sortOrder: 60, isActive: true },
      { kind: "blog", title: "آخرین مقالات بلاگ", subtitle: "راهنمای خرید، فروش و سرمایه‌گذاری در املاک", props: { limit: 4 }, sortOrder: 70, isActive: true },
      { kind: "faq", title: "سوالات متداول", subtitle: "پاسخ به رایج‌ترین پرسش‌های شما", props: {}, sortOrder: 80, isActive: true },
    ]);
  }

  // Admin user (idempotent)
  const admin = await db.select().from(users).where(eq(users.phone, "09120000000")).limit(1);
  if (!admin[0]) {
    await db.insert(users).values({
      phone: "09120000000",
      name: "مدیر کل",
      role: "admin",
      isVerified: true,
    });
  } else if (admin[0].role !== "admin") {
    await db.update(users).set({ role: "admin", isVerified: true }).where(eq(users.id, admin[0].id));
  }

  // Default site settings (idempotent — only insert if key not present)
  const defaults: Record<string, unknown> = {
    site_name: "املاک‌یاب",
    site_tagline: "سامانه جامع آگهی املاک ایران",
    site_description: "بزرگترین مرجع آگهی خرید، فروش، رهن، اجاره و رزرو روزانه املاک با جستجوی هوشمند و نقشه.",
    site_logo_url: "",
    site_phone: "021-12345678",
    site_email: "info@amlak.example.com",
    site_address: "تهران، خیابان ولیعصر، پلاک ۱۲۳",
    site_working_hours: "شنبه تا پنج‌شنبه ۸ الی ۲۰",
    social_telegram: "https://t.me/amlakyab",
    social_instagram: "https://instagram.com/amlakyab",
    social_twitter: "",
    social_linkedin: "",
    booking_default_commission: 10,
  };
  for (const [k, v] of Object.entries(defaults)) {
    await db.insert(settings).values({ key: k, value: v as never }).onConflictDoNothing();
  }

  // Mark daily-rental categories as paid & require package by default
  await db.update(categories).set({ isPaid: true, requiresPackage: true })
    .where(eq(categories.dealType, "daily"));
  // Also mark preSale as paid
  await db.update(categories).set({ isPaid: true, requiresPackage: false, freeListingPrice: 2_000_000 })
    .where(eq(categories.dealType, "preSale"));

  // Blog categories & sample posts
  const bc = await db.execute<{ c: number }>(sql`select count(*)::int as c from blog_categories`);
  if ((bc.rows[0]?.c ?? 0) === 0) {
    const bcats = await db.insert(blogCategories).values([
      { slug: "buy-guide", name: "راهنمای خرید ملک", description: "همه چیز درباره خرید ملک در ایران" },
      { slug: "investment", name: "سرمایه‌گذاری در املاک", description: "استراتژی‌های سرمایه‌گذاری در بازار ملک" },
      { slug: "law", name: "قوانین و مقررات", description: "قوانین حقوقی مرتبط با معاملات ملکی" },
      { slug: "design", name: "طراحی و دکوراسیون", description: "ایده‌های طراحی داخلی و بازسازی" },
      { slug: "tips", name: "نکات و ترفندها", description: "نکات کاربردی برای خرید، فروش و اجاره" },
    ]).returning();

    const posts: (typeof blogPosts.$inferInsert)[] = [
      {
        slug: "10-nokte-mohem-baray-kharid-khaneh",
        title: "۱۰ نکته مهم برای خرید خانه در سال ۱۴۰۴",
        excerpt: "قبل از هر خرید ملکی، این ۱۰ نکته حیاتی را بدانید تا از بازار ملک بیشترین بهره را ببرید.",
        body: buildLongArticle([
          "خرید خانه یکی از مهم‌ترین تصمیمات مالی هر فرد در طول زندگی است. در این مقاله به مهم‌ترین نکاتی که باید قبل از خرید ملک به آن‌ها توجه کنید می‌پردازیم.",
          "بررسی موقعیت مکانی، وضعیت سند، سن بنا، امکانات محله، دسترسی به حمل و نقل عمومی و مدارس، و پیش‌بینی روند قیمت در آینده از جمله فاکتورهای مهم هستند.",
          "همچنین توصیه می‌کنیم قبل از عقد قرارداد، حتماً از کارشناسان رسمی دادگستری برای ارزیابی قیمت ملک کمک بگیرید و از یک وکیل مجرب برای بررسی مدارک استفاده کنید.",
        ]),
        coverImage: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=1200&auto=format",
        authorName: "امیر رضایی",
        categoryId: bcats[0]?.id,
        tags: ["خرید خانه", "راهنما", "املاک", "سرمایه‌گذاری"],
        readingMinutes: 8,
        isFeatured: true,
        metaTitle: "۱۰ نکته مهم برای خرید خانه — راهنمای جامع خرید ملک",
        metaDescription: "قبل از هر خرید ملکی، این ۱۰ نکته حیاتی را بدانید. راهنمای کامل خرید ملک در سال ۱۴۰۴.",
        metaKeywords: "خرید خانه, راهنمای خرید ملک, بازار ملک ایران, سرمایه‌گذاری در املاک",
      },
      {
        slug: "sarmayegozari-hosmandaneh-dar-amlak",
        title: "چگونه در املاک هوشمندانه سرمایه‌گذاری کنیم؟",
        excerpt: "استراتژی‌های اثبات شده برای سرمایه‌گذاری موفق در بازار مسکن ایران با کمترین ریسک.",
        body: buildLongArticle([
          "بازار املاک ایران در سال‌های اخیر پتانسیل بالایی برای سرمایه‌گذاری داشته است. اما موفقیت در این بازار نیازمند دانش و استراتژی مناسب است.",
          "بهترین راه برای شروع، خرید ملک در مناطقی است که در حال توسعه هستند اما هنوز به اوج قیمت خود نرسیده‌اند. این کار به شما امکان می‌دهد از رشد آینده قیمت‌ها بهره ببرید.",
          "همچنین توجه به بازار اجاره در منطقه‌های دانشجویی، تجاری و اداری می‌تواند بازدهی نقدینگی بسیار خوبی داشته باشد.",
        ]),
        coverImage: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200&auto=format",
        authorName: "سارا محمدی",
        categoryId: bcats[1]?.id,
        tags: ["سرمایه‌گذاری", "املاک", "بازار مسکن"],
        readingMinutes: 6,
        isFeatured: true,
        metaTitle: "چگونه هوشمندانه در املاک سرمایه‌گذاری کنیم؟",
        metaDescription: "استراتژی‌های اثبات شده برای سرمایه‌گذاری موفق در بازار مسکن.",
        metaKeywords: "سرمایه گذاری در املاک, بازار مسکن, پس انداز, سود",
      },
      {
        slug: "ghavanin-e-mohem-e-ejare-melki",
        title: "قوانین مهم اجاره ملک که مستاجرها باید بدانند",
        excerpt: "همه چیز درباره حقوق و وظایف مستاجر و موجر طبق قانون روابط موجر و مستاجر.",
        body: buildLongArticle([
          "قرارداد اجاره یکی از رایج‌ترین قراردادهای حقوقی است. آشنایی با قوانین آن هم برای مستاجر و هم موجر ضروری است.",
          "مواردی مانند مدت اجاره، ودیعه، اجاره ماهانه، تخلیه و تمدید در قانون کاملاً تعریف شده‌اند. عدم آشنایی می‌تواند مشکلاتی جدی ایجاد کند.",
        ]),
        coverImage: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=1200&auto=format",
        authorName: "دکتر حسینی",
        categoryId: bcats[2]?.id,
        tags: ["قوانین", "اجاره", "حقوق"],
        readingMinutes: 5,
        metaTitle: "قوانین مهم اجاره ملک",
        metaDescription: "حقوق و وظایف مستاجر و موجر طبق قانون.",
        metaKeywords: "قانون اجاره, حقوق مستاجر, ودیعه, تخلیه",
      },
      {
        slug: "dekorasion-manzel-100-metri",
        title: "دکوراسیون منزل ۱۰۰ متری با بودجه محدود",
        excerpt: "۱۵ ایده کاربردی برای دکوراسیون خانه‌های کوچک با کمترین هزینه و بیشترین تأثیر.",
        body: buildLongArticle([
          "دکوراسیون خانه‌های کوچک با بودجه محدود چالشی جذاب است. استفاده از رنگ‌های روشن، مبلمان چندکاره و نور طبیعی می‌تواند فضا را بزرگتر نشان دهد.",
          "همچنین استفاده از آینه‌های بزرگ، قفسه‌های عمودی و کاهش شلوغی فضا از ترفندهای موثر است.",
        ]),
        coverImage: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&auto=format",
        authorName: "مهناز کاظمی",
        categoryId: bcats[3]?.id,
        tags: ["دکوراسیون", "طراحی داخلی", "خانه کوچک"],
        readingMinutes: 7,
        metaTitle: "دکوراسیون منزل ۱۰۰ متری",
        metaDescription: "۱۵ ایده کاربردی برای دکوراسیون خانه‌های کوچک.",
        metaKeywords: "دکوراسیون, طراحی داخلی, منزل کوچک, بودجه محدود",
      },
      {
        slug: "5-eshtebah-forushandegan-melk",
        title: "۵ اشتباه رایج فروشندگان ملک که سود شما را کم می‌کند",
        excerpt: "برای فروش ملک به بهترین قیمت، از این اشتباهات پرهیز کنید.",
        body: buildLongArticle([
          "قیمت‌گذاری نامناسب، تصاویر بی‌کیفیت، عدم آماده‌سازی خانه برای بازدید و انتخاب مشاور نامناسب از جمله رایج‌ترین اشتباهات فروشندگان است.",
          "با رعایت نکات ساده می‌توانید ملک خود را سریع‌تر و به قیمت بهتری بفروشید.",
        ]),
        coverImage: "https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&auto=format",
        authorName: "رضا کریمی",
        categoryId: bcats[4]?.id,
        tags: ["فروش ملک", "نکات", "تجربه"],
        readingMinutes: 4,
        metaTitle: "۵ اشتباه رایج فروشندگان ملک",
        metaDescription: "برای فروش ملک به بهترین قیمت، از این اشتباهات پرهیز کنید.",
        metaKeywords: "فروش ملک, نکات, اشتباهات رایج",
      },
    ];
    await db.insert(blogPosts).values(posts);
  }

  // Discount codes
  const dc = await db.execute<{ c: number }>(sql`select count(*)::int as c from discount_codes`);
  if ((dc.rows[0]?.c ?? 0) === 0) {
    await db.insert(discountCodes).values(DISCOUNTS);
  }

  // Tickets
  const tk = await db.execute<{ c: number }>(sql`select count(*)::int as c from tickets`);
  if ((tk.rows[0]?.c ?? 0) === 0) {
    for (const t of TICKETS) {
      const [row] = await db
        .insert(tickets)
        .values({
          userName: "کاربر آزمایشی",
          userPhone: "09121234567",
          category: t.category,
          priority: "normal",
          subject: t.subject,
          body: t.body,
          status: "open",
        })
        .returning();
      await db.insert(ticketMessages).values({
        ticketId: row.id,
        sender: "user",
        body: t.body,
      });
      await db.insert(ticketMessages).values({
        ticketId: row.id,
        sender: "admin",
        body: "سلام، درخواست شما در حال بررسی است. به زودی پاسخ داده می‌شود.",
      });
    }
  }

  // Price history for each neighborhood (last 12 months, chronological)
  const ph = await db.execute<{ c: number }>(sql`select count(*)::int as c from price_history`);
  if ((ph.rows[0]?.c ?? 0) === 0) {
    const neighs = await db.select().from(neighborhoods);
    const rows: (typeof priceHistory.$inferInsert)[] = [];
    // Build the last 12 shamsi months relative to today
    const months: string[] = [];
    const gDate = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(gDate.getFullYear(), gDate.getMonth() - i, 1);
      const j = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
      months.push(`${j.jy}-${String(j.jm).padStart(2, "0")}`);
    }
    for (const n of neighs) {
      const base = n.avgPrice ?? 60_000_000;
      months.forEach((mk, idx) => {
        const noise = 1 + (Math.random() - 0.5) * 0.06;
        const growth = 1 + idx * 0.015; // gradual growth month by month
        const avg = Math.round(base * noise * growth);
        rows.push({
          neighborhoodId: n.id,
          monthKey: mk,
          avgPricePerMeter: avg,
          minPricePerMeter: Math.round(avg * 0.72),
          maxPricePerMeter: Math.round(avg * 1.38),
          samples: 10 + Math.floor(Math.random() * 40),
        });
      });
    }
    if (rows.length > 0) await db.insert(priceHistory).values(rows);
  }

  // Seed default price-estimator config (global)
  const pec = await db.execute<{ c: number }>(sql`select count(*)::int as c from price_estimator_config`);
  if ((pec.rows[0]?.c ?? 0) === 0) {
    await db.insert(priceEstimatorConfig).values({
      scopeType: "global",
      scopeId: null,
      basePricePerMeter: 60_000_000,
      floorCoef: 1,
      ageCoef: -2,
      elevatorCoef: 5,
      parkingCoef: 6,
      storageCoef: 3,
      documentSingleCoef: 5,
      documentSharedCoef: -8,
      southCoef: 4,
      cornerCoef: 6,
      poolCoef: 3,
    });
  }

  // Add media (video/tour) to some existing sale-villa & daily properties (idempotent)
  await db
    .update(properties)
    .set({
      videos: [
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
      ],
      virtualTourUrl: "https://kuula.co/share/collection/7l1cy?fs=1&vr=1",
      floorPlanUrl:
        "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=1200&auto=format",
      threeDModelUrl: "https://sketchfab.com/models/example",
      brochureUrl: "https://example.com/brochure.pdf",
      hasTour: true,
    })
    .where(and(eq(properties.hasTour, true), sql`(${properties.videos})::text = '[]' OR ${properties.videos} IS NULL`));

  // Sample chat
  const cc = await db.execute<{ c: number }>(sql`select count(*)::int as c from chat_conversations`);
  if ((cc.rows[0]?.c ?? 0) === 0) {
    const [prop] = await db.select().from(properties).limit(1);
    if (prop) {
      const [conv] = await db
        .insert(chatConversations)
        .values({
          propertyId: prop.id,
          guestName: "علی احمدی",
          guestPhone: "09121234567",
          ownerName: "کارشناس آژانس",
        })
        .returning();
      await db.insert(chatMessages).values([
        { conversationId: conv.id, sender: "guest", body: "سلام، این آگهی هنوز موجود است؟" },
        { conversationId: conv.id, sender: "owner", body: "سلام. بله در دسترس است. ساعت بازدید هماهنگ کنیم؟" },
        { conversationId: conv.id, sender: "guest", body: "بله، فردا صبح ۱۰ خوب است." },
      ]);
    }
  }

  // ─── SMS Templates ──────────────────────────────────────────────
  await seedSmsTemplates();
}

const DEFAULT_SMS_TEMPLATES: Array<{
  key: string; label: string; body: string; variables: string[]; description: string;
}> = [
  { key: "otp", label: "کد تایید ورود (OTP)", variables: ["code"],
    description: "کد ۶ رقمی ورود که برای احراز هویت ارسال می‌شود",
    body: "کد تایید املاک‌یاب:\n{{code}}\n\nاین کد را در اختیار کسی قرار ندهید." },
  { key: "booking_new_for_host", label: "درخواست رزرو جدید (به میزبان)", variables: ["hostName","guestName","checkIn","checkOut","nights","propertyTitle"],
    description: "به میزبان اطلاع می‌دهد که درخواست رزرو جدیدی دریافت کرده",
    body: "{{hostName}} عزیز\nدرخواست رزرو جدیدی برای «{{propertyTitle}}» دریافت کردید.\nمهمان: {{guestName}}\nتاریخ: {{checkIn}} تا {{checkOut}} ({{nights}} شب)\nبرای مشاهده وارد پنل میزبان شوید." },
  { key: "booking_confirmed_for_guest", label: "تایید رزرو (به مهمان)", variables: ["guestName","bookingId","propertyTitle","checkIn","checkOut","total"],
    description: "پس از تایید رزرو، به مهمان پیامک تایید ارسال می‌شود",
    body: "{{guestName}} عزیز\nرزرو شما با کد {{bookingId}} تایید شد.\nاقامتگاه: {{propertyTitle}}\nتاریخ: {{checkIn}} تا {{checkOut}}\nمبلغ: {{total}} تومان" },
  { key: "booking_paid_for_host", label: "پرداخت رزرو (به میزبان)", variables: ["hostName","guestName","propertyTitle","hostShare"],
    description: "به میزبان اطلاع پرداخت مهمان را می‌دهد",
    body: "{{hostName}} عزیز\nمهمان «{{guestName}}» پرداخت رزرو «{{propertyTitle}}» را انجام داد.\nسهم شما: {{hostShare}} تومان به کیف پول اضافه شد." },
  { key: "booking_cancelled_for_host", label: "لغو رزرو (به میزبان)", variables: ["hostName","guestName","bookingId","propertyTitle"],
    description: "به میزبان اطلاع می‌دهد که رزرو لغو شد",
    body: "{{hostName}} عزیز\nرزرو #{{bookingId}} در «{{propertyTitle}}» توسط مهمان لغو شد." },
  { key: "booking_cancelled_for_guest", label: "لغو رزرو (به مهمان)", variables: ["guestName","bookingId"],
    description: "به مهمان تایید لغو رزرو ارسال می‌شود",
    body: "{{guestName}} عزیز\nرزرو #{{bookingId}} با موفقیت لغو شد. مبلغ به کیف پول شما بازگشت داده می‌شود." },
  { key: "payout_processed", label: "تسویه حساب موفق (به میزبان)", variables: ["hostName","amount","balance"],
    description: "پس از تسویه حساب مدیر، به میزبان اطلاع داده می‌شود",
    body: "{{hostName}} عزیز\nتسویه حساب شما به مبلغ {{amount}} تومان انجام شد.\nموجودی جدید کیف پول: {{balance}} تومان" },
  { key: "inquiry_new_for_host", label: "استعلام رزرو جدید (به میزبان)", variables: ["hostName","cityName","checkIn","checkOut","guests","inquiryUrl"],
    description: "استعلام هوشمند جدید در منطقه میزبان — درخواست پیشنهاد قیمت",
    body: "{{hostName}} عزیز\nمسافری برای شهر {{cityName}} از {{checkIn}} تا {{checkOut}} ({{guests}} نفر) درخواست رزرو داده.\nبرای پیشنهاد قیمت (بدون ورود به پنل، فقط ۲۰ دقیقه معتبر است): {{inquiryUrl}}" },
  { key: "inquiry_response_for_guest", label: "پاسخ استعلام (به مهمان)", variables: ["guestName","hostName","offerPrice"],
    description: "به کاربر اطلاع می‌دهد که یک میزبان به استعلامش پاسخ داد",
    body: "{{guestName}} عزیز\nمیزبان «{{hostName}}» به استعلام شما پاسخ داد.\nپیشنهاد قیمت: {{offerPrice}} تومان/شب" },
  { key: "chat_new_message", label: "پیام چت جدید", variables: ["recipientName","senderName","propertyTitle"],
    description: "پیام چت جدید در آگهی از طرف کاربر یا مهمان",
    body: "{{recipientName}} عزیز\nپیام جدیدی از «{{senderName}}» درباره آگهی «{{propertyTitle}}» دارید.\nبرای مشاهده وارد پنل شوید." },
  { key: "host_approved", label: "تایید درخواست میزبانی", variables: ["hostName"],
    description: "پس از تایید مدیر، پنل میزبانی برای کاربر فعال می‌شود",
    body: "{{hostName}} عزیز\nدرخواست میزبانی شما تایید شد! از پنل میزبان می‌توانید اقامتگاه ثبت کنید." },
  { key: "host_rejected", label: "رد درخواست میزبانی", variables: ["hostName"],
    description: "به کاربر رد شدن درخواست میزبانی اطلاع داده می‌شود",
    body: "متأسفانه درخواست میزبانی {{hostName}} تایید نشد. برای اطلاعات بیشتر با پشتیبانی تماس بگیرید." },
];

async function seedSmsTemplates() {
  const existing = await db.select({ key: smsTemplates.key }).from(smsTemplates);
  const existingKeys = new Set(existing.map((r) => r.key));
  const toInsert = DEFAULT_SMS_TEMPLATES.filter((t) => !existingKeys.has(t.key)).map((t) => ({
    key: t.key, label: t.label, provider: "sms.ir" as const, method: "pattern" as const,
    body: t.body, variables: t.variables, description: t.description, isActive: true,
  }));
  if (toInsert.length > 0) await db.insert(smsTemplates).values(toInsert);
}

/**
 * Auto-archive expired properties. Runs on every home render (cheap).
 * Silent no-op if the table doesn't exist yet.
 */
export async function archiveExpired() {
  try {
    await db
      .update(properties)
      .set({ status: "archived" })
      .where(and(eq(properties.status, "published"), lt(properties.expiresAt, sql`now()`)));
  } catch {
    // schema not ready yet, safe to ignore
  }
}

/** Build a long article body from paragraph seeds. */
function buildLongArticle(seedParagraphs: string[]): string {
  const extras = [
    "## نکات کلیدی\n\nدر ادامه چند نکته مهم که هر خریدار یا فروشنده باید بداند را با هم مرور می‌کنیم. این نکات بر پایه تجربه‌ی صدها معامله موفق در بازار املاک ایران استخراج شده‌اند.",
    "### تحقیق کامل قبل از تصمیم‌گیری\n\nهیچ‌گاه در یک تصمیم مالی بزرگ عجله نکنید. حداقل ۳ گزینه مشابه را با هم مقایسه کنید و از کارشناسان مستقل کمک بگیرید.",
    "### مذاکره حرفه‌ای\n\nدر مذاکره، همیشه یک گزینه جایگزین داشته باشید. این کار قدرت چانه‌زنی شما را به شکل چشمگیری افزایش می‌دهد.",
    "### مدارک و اسناد\n\nبررسی دقیق سند مالکیت، پایان کار، عدم خلافی و نداشتن رهن و بازداشت از ملزومات یک معامله امن است.",
    "### جمع‌بندی\n\nبا رعایت این اصول ساده اما مؤثر، می‌توانید بهترین معامله را برای خود رقم بزنید. تیم کارشناسی املاک‌یاب همراه شماست تا در هر مرحله راهنمایی‌های لازم را دریافت کنید.",
  ];
  return [...seedParagraphs, ...extras].join("\n\n");
}

/** Filter banned words dynamically loaded from DB */
let bannedCache: { words: string[]; ts: number } = { words: [], ts: 0 };
const CACHE_MS = 60_000;

export async function getBannedWords(scope: "chat" | "listing" | "all" = "all"): Promise<string[]> {
  if (Date.now() - bannedCache.ts < CACHE_MS) return bannedCache.words;
  const rows = await db
    .select()
    .from(bannedWords)
    .where(inArray(bannedWords.scope, scope === "all" ? ["all", "chat", "listing"] : [scope, "all"]));
  const words = rows.map((r) => r.word);
  bannedCache = { words, ts: Date.now() };
  return words;
}

export function filterText(text: string, words: string[]): { filtered: string; hits: string[] } {
  const hits: string[] = [];
  let out = text;
  for (const w of words) {
    if (out.includes(w)) {
      hits.push(w);
      out = out.replaceAll(w, "•".repeat(w.length));
    }
  }
  return { filtered: out, hits };
}
