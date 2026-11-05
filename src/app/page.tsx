import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import { Icon } from "@/components/Icon";
import { OptimizedImage } from "@/components/OptimizedImage";
import { PropertyCard } from "@/components/PropertyCard";
import { SetupNeeded } from "@/components/SetupNeeded";
import { formatNumber } from "@/lib/format";
import { getSiteSettings } from "@/lib/settings";
import { getSiteUrl } from "@/lib/site-url";
import { getStats, listCategories, listProperties } from "@/lib/queries";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [url, settings] = await Promise.all([getSiteUrl(), getSiteSettings()]);
  return {
    title: { absolute: `${settings.siteName} | خرید، اجاره و رزرو اقامتگاه` },
    description: settings.siteDescription,
    alternates: { canonical: url },
    openGraph: { url, title: settings.siteName, description: settings.siteDescription },
  };
}

const categoryPhotos = [
  "photo-1600596542815-ffad4c1539a9",
  "photo-1600607687939-ce8a6c25118c",
  "photo-1600566753086-00f18fb6b3ea",
  "photo-1600047509807-ba8f99d2cdde",
  "photo-1600585154340-be6161a56a0c",
  "photo-1600607687920-4e2a09cf159d",
];
function stockPhoto(id: string, width: number) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=78`;
}

export default async function HomePage() {
  const SITE_URL = await getSiteUrl();
  const settings = await getSiteSettings();
  let homeData: {
    featured: Awaited<ReturnType<typeof listProperties>>;
    latest: Awaited<ReturnType<typeof listProperties>>;
    cats: Awaited<ReturnType<typeof listCategories>>;
    stats: Awaited<ReturnType<typeof getStats>>;
    faqRows: (typeof faqs.$inferSelect)[];
  } | undefined;
  let queryError: string | undefined;
  try {
    const [featured, latest, cats, stats, faqRows] = await Promise.all([
      listProperties({ featuredOnly: true, limit: 8 }),
      listProperties({ limit: 16, sort: "recent" }),
      listCategories(),
      getStats(),
      db.select().from(faqs).orderBy(faqs.sortOrder),
    ]);
    homeData = { featured, latest, cats, stats, faqRows };
  } catch (err) {
    queryError = err instanceof Error ? err.message : String(err);
  }
  if (!homeData) return <SetupNeeded error={process.env.NODE_ENV === "production" ? undefined : queryError} />;

  const { featured, latest, cats, stats, faqRows } = homeData;
  const heroProperty = featured.items[0] ?? latest.items[0];
  const detailProperty = latest.items.find((item) => item.id !== heroProperty?.id && item.coverImage);
  const featuredIds = new Set(featured.items.map((property) => property.id));
  const latestItems = latest.items.filter((property) => !featuredIds.has(property.id)).slice(0, 8);
  const categoryImage = (name: string, index: number) => {
    const property = [...featured.items, ...latest.items].find((item) => item.categoryName === name && item.coverImage);
    return cats.find((category) => category.name === name)?.coverImage || property?.coverImage || stockPhoto(categoryPhotos[index % categoryPhotos.length], 720);
  };
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: settings.siteName,
      url: SITE_URL,
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/properties?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "RealEstateAgent",
      name: settings.siteName,
      url: SITE_URL,
      areaServed: "IR",
      logo: settings.siteLogoUrl ? new URL(settings.siteLogoUrl, SITE_URL).href : undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqRows.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <section className="relative isolate overflow-hidden bg-[#f5f6f1]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-48 -z-10 h-[34rem] w-[34rem] rounded-full bg-[#e6ecdf] blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-56 -left-40 -z-10 h-[32rem] w-[32rem] rounded-full bg-[#e8e9dc] blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-9 px-4 pb-10 pt-9 sm:px-6 sm:pb-16 sm:pt-14 lg:grid-cols-[.92fr_1.08fr] lg:gap-16 lg:px-8 lg:pb-20 lg:pt-16">
          <div className="min-w-0 text-right">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#d9e1d4] bg-white/80 px-4 py-2 text-xs font-bold text-[#45644b] shadow-sm"><span className="h-2 w-2 rounded-full bg-[#789176]" /> خرید، اجاره و اقامت در یک جا</p>
            <h1 className="mt-6 max-w-2xl text-[2.45rem] font-black leading-[1.5] tracking-tight text-[#1b3428] sm:text-5xl sm:leading-[1.4] lg:text-[3.65rem]">خانه‌ی بعدی‌تان،<br /><span className="text-[#6e886c]">از همین‌جا.</span></h1>
            <p className="mt-4 max-w-xl text-sm leading-8 text-[#5d695f] sm:text-base">برای خرید، اجاره یا چند روز اقامت، گزینه‌های واقعی را پیدا کنید و با خیال آسوده انتخاب کنید.</p>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3 text-xs font-semibold text-[#465a4a] sm:text-sm"><span className="inline-flex items-center gap-2"><Icon name="Eye" size={17} className="text-[#789176]" /> جست‌وجو بر اساس شهر</span><span className="inline-flex items-center gap-2"><Icon name="BadgeCheck" size={17} className="text-[#789176]" /> آگهی‌های تأییدشده</span></div>
            <div className="mt-8 grid max-w-lg grid-cols-3 gap-3 border-t border-[#dce2d7] pt-5 sm:gap-8">{[[stats.properties, "آگهی فعال"], [stats.verified, "ملک تأییدشده"], [stats.agencies, "آژانس همکار"]].map(([value, label]) => <div key={String(label)}><p className="text-xl font-black text-[#294a36] sm:text-2xl">{formatNumber(Number(value))}</p><p className="mt-1 text-[10px] text-[#758078] sm:text-xs">{label}</p></div>)}</div>
          </div>

          <div className="relative min-w-0 lg:pr-2">
            <div className="relative aspect-[1.15/1] overflow-hidden rounded-[2rem] bg-[#d9dfd3] shadow-[0_32px_80px_-34px_rgba(29,58,45,.42)] sm:aspect-[1.35/1] lg:aspect-[1.03/1]">
              <OptimizedImage src={heroProperty?.coverImage || stockPhoto("photo-1600607687939-ce8a6c25118c", 1500)} alt={heroProperty?.title || "خانه‌ای روشن و آرام در میان فضای سبز"} fill sizes="(max-width: 1024px) 100vw, 53vw" preload className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#152c25]/75 via-[#152c25]/5 to-black/10" />
              <div className="absolute right-5 top-5 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/90 px-3.5 py-2 text-[11px] font-extrabold text-[#31533b] shadow-lg backdrop-blur-md sm:right-7 sm:top-7 sm:text-xs"><Icon name="BadgeCheck" size={16} className="text-[#628064]" /> انتخابی با اطمینان بیشتر</div>
              <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white sm:inset-x-7 sm:bottom-7"><div className="min-w-0"><p className="text-xs font-medium text-white/80">پیشنهاد برای شروع</p><p className="mt-1 truncate text-lg font-black sm:text-2xl">{heroProperty?.title || "خانه‌ای که به شما نزدیک است"}</p></div><span className="shrink-0 rounded-full border border-white/30 bg-white/15 px-3 py-2 text-xs font-bold backdrop-blur-md">{heroProperty?.cityName || "سراسر ایران"}</span></div>
            </div>
            {detailProperty?.coverImage && <Link href={propertyHref(detailProperty.slug)} className="absolute -bottom-5 left-4 hidden w-56 items-center gap-3 rounded-2xl border border-[#eeeee8] bg-white p-2.5 shadow-[0_18px_45px_-22px_rgba(24,48,34,.45)] transition hover:-translate-y-1 sm:flex lg:-left-7 lg:w-60"><div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100"><OptimizedImage src={detailProperty.coverImage} alt={detailProperty.title} fill sizes="80px" className="object-cover" /></div><div className="min-w-0"><p className="text-[10px] font-semibold text-slate-500">یک پیشنهاد دیگر</p><p className="mt-1 line-clamp-2 text-xs font-bold leading-5 text-slate-900">{detailProperty.title}</p></div></Link>}
          </div>
        </div>

        <div className="relative z-10 mx-auto -mt-2 max-w-7xl px-4 pb-8 sm:px-6 sm:pb-10 lg:-mt-14 lg:px-8">
          <form action="/properties" method="get" className="rounded-[1.75rem] border border-[#e9ebe4] bg-white p-4 shadow-[0_24px_65px_-30px_rgba(25,55,40,.32)] sm:p-6 lg:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-extrabold text-[#233d30] sm:text-lg">جست‌وجوی ملک و اقامتگاه</h2><p className="mt-1 text-xs text-slate-500">مقصد و نوع موردنظرتان را انتخاب کنید.</p></div><Link href="/map" className="inline-flex items-center gap-2 rounded-xl bg-[#f1f4ef] px-3.5 py-2.5 text-xs font-bold text-[#345944] transition hover:bg-[#e7eee5]"><Icon name="Map1" size={16} /> دیدن روی نقشه</Link></div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[.85fr_.95fr_1.5fr_auto] lg:gap-4">
              <label className="text-[11px] font-bold text-slate-600 sm:text-xs">نوع معامله<select name="deal" defaultValue="" className="mt-2 h-12 w-full rounded-xl border border-[#e5e8e1] bg-[#fafbf8] px-3 text-sm text-slate-800 outline-none transition focus:border-[#718d76] focus:ring-2 focus:ring-[#718d76]/15"><option value="">همه معاملات</option><option value="sale">خرید ملک</option><option value="rent">رهن و اجاره</option><option value="mortgage">رهن کامل</option><option value="daily">اقامت روزانه</option></select></label>
              <label className="text-[11px] font-bold text-slate-600 sm:text-xs">دسته‌بندی<select name="categorySlug" defaultValue="" className="mt-2 h-12 w-full rounded-xl border border-[#e5e8e1] bg-[#fafbf8] px-3 text-sm text-slate-800 outline-none transition focus:border-[#718d76] focus:ring-2 focus:ring-[#718d76]/15"><option value="">همه دسته‌ها</option>{cats.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}</select></label>
              <label className="text-[11px] font-bold text-slate-600 sm:text-xs">مقصد یا نام ملک<input name="q" placeholder="مثلاً ویلا در سرعین" className="mt-2 h-12 w-full rounded-xl border border-[#e5e8e1] bg-[#fafbf8] px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#718d76] focus:ring-2 focus:ring-[#718d76]/15" /></label>
              <button className="mt-auto inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#244a35] px-7 text-sm font-bold text-white shadow-sm transition hover:bg-[#193c2b] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234a36]"><Icon name="SearchNormal1" size={18} /> جست‌وجو</button>
            </div>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20"><SectionHeader title="اول مقصد را انتخاب کنید" subtitle="دسته‌بندی‌های پرجست‌وجو برای شروع سریع‌تر" /><div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">{cats.slice(0, 6).map((category, index) => <Link key={category.id} href={`/properties?categorySlug=${category.slug}`} className="group overflow-hidden rounded-2xl border border-[#e8e9e3] bg-white transition duration-300 hover:-translate-y-1 hover:border-[#bdcbbb] hover:shadow-xl hover:shadow-[#1c3c2b]/8"><div className="relative aspect-[1.13/1] overflow-hidden bg-[#e8eae3]"><OptimizedImage width={720} height={640} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw" src={categoryImage(category.name, index)} alt={`تصویر ${category.name}`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-[#172b22]/65 via-transparent to-transparent" /><span className="absolute inset-x-3 bottom-3 text-sm font-extrabold text-white drop-shadow-sm sm:inset-x-4 sm:bottom-4">{category.name}</span></div><div className="flex items-center justify-between px-3 py-3 sm:px-4"><span className="text-[10px] text-slate-500 sm:text-xs">مشاهده آگهی‌ها</span><Icon name="ArrowLeft2" size={15} className="text-[#66816b] transition group-hover:-translate-x-1" /></div></Link>)}</div></section>

      {featured.items.length > 0 && <section className="border-y border-[#e7e9e2] bg-[#f8f8f4] py-12 sm:py-16 lg:py-20"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><SectionHeader title="منتخب‌های امروز" subtitle="آگهی‌هایی که برای بررسی بیشتر پیشنهاد می‌کنیم" action={{ href: "/properties?featuredOnly=1", label: "دیدن همه منتخب‌ها" }} /><div className="mt-6 grid gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">{featured.items.slice(0, 4).map((property) => <PropertyCard key={property.id} p={property} />)}</div></div></section>}

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20"><div className="grid overflow-hidden rounded-[1.8rem] bg-[#1d3c2d] md:grid-cols-[1.05fr_.95fr]"><div className="flex flex-col justify-center px-6 py-9 text-white sm:px-10 sm:py-12 lg:px-14"><p className="text-xs font-bold tracking-wide text-[#c5d5bf]">سفر با چند انتخاب ساده</p><h2 className="mt-4 text-3xl font-black leading-[1.65] sm:text-4xl">چند روز،<br />در جای دلخواهتان.</h2><p className="mt-3 max-w-lg text-sm leading-8 text-white/75">اقامتگاه روزانه را با مقصد و تاریخ سفر پیدا کنید یا با یک استعلام، پیشنهاد چند میزبان را یک‌جا ببینید.</p><div className="mt-6 flex flex-wrap gap-3"><Link href="/daily" className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#1d3c2d] transition hover:bg-[#eef2eb]">جست‌وجوی اقامتگاه</Link><Link href="/inquiry" className="rounded-xl border border-white/30 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10">استعلام هوشمند</Link></div></div><div className="relative min-h-64 bg-[#708573] sm:min-h-80 md:min-h-full"><OptimizedImage src={detailProperty?.coverImage || stockPhoto("photo-1510798831971-661eb04b3739", 1100)} alt={detailProperty?.title || "اقامتگاه در دل طبیعت"} fill sizes="(max-width: 768px) 100vw, 48vw" loading="lazy" className="object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-[#142b20]/25 to-transparent md:bg-gradient-to-l md:from-transparent md:to-[#1d3c2d]/20" /></div></div></section>

      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8 lg:pb-20"><SectionHeader title="تازه به بازار آمده‌اند" subtitle="جدیدترین آگهی‌های ثبت‌شده" action={{ href: "/properties", label: "مشاهده همه آگهی‌ها" }} /><div className="mt-6 grid gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">{latestItems.map((property) => <PropertyCard key={property.id} p={property} />)}</div>{latestItems.length === 0 && <p className="mt-6 rounded-2xl bg-slate-50 p-8 text-center text-sm text-slate-500">آگهی تازه‌ای برای نمایش وجود ندارد.</p>}</section>

      <section className="border-y border-[#e6e9e2] bg-[#f8f8f4] py-12 sm:py-16"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><SectionHeader title="اطلاعات بیشتر، انتخاب مطمئن‌تر" subtitle="ابزارهای کاربردی برای پیش از معامله" /><div className="mt-6 grid gap-3 sm:mt-8 md:grid-cols-3"><ToolLink href="/map" icon="Map1" title="جست‌وجو روی نقشه" description="ملک‌ها را در محدوده دلخواه خود پیدا کنید." /><ToolLink href="/tools/price-estimator" icon="Chart" title="تخمین قیمت ملک" description="قیمت را با توجه به مشخصات و منطقه بررسی کنید." /><ToolLink href="/tools/commission" icon="MoneyRecive" title="محاسبه کمیسیون" description="هزینه معامله را پیش از توافق برآورد کنید." /></div></div></section>

      {faqRows.length > 0 && <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[.7fr_1.3fr] lg:px-8 lg:py-20"><div><p className="text-xs font-bold text-[#66816b]">راهنمای شما</p><h2 className="mt-3 text-2xl font-black text-[#1d3428]">پرسش‌های متداول</h2><p className="mt-3 text-sm leading-7 text-slate-500">پاسخ پرسش‌های رایج درباره جست‌وجو، آگهی و رزرو را بخوانید.</p><Link href="/support" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#45684e]">ارتباط با پشتیبانی <Icon name="ArrowLeft2" size={16} /></Link></div><div className="divide-y divide-[#e5e8e1] border-y border-[#e5e8e1]">{faqRows.map((faq) => <details key={faq.id} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-sm font-bold text-slate-900">{faq.question}<span className="text-xl font-normal text-[#68836d] transition group-open:rotate-45">+</span></summary><p className="mt-3 text-sm leading-8 text-slate-600">{faq.answer}</p></details>)}</div></section>}
    </>
  );
}

function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: { href: string; label: string } }) {
  return <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-xl font-extrabold text-[#1d3428] md:text-2xl">{title}</h2>{subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}</div>{action && <Link href={action.href} className="inline-flex shrink-0 items-center gap-2 text-xs font-bold text-[#45684e] transition hover:text-[#1d3c2d] md:text-sm">{action.label}<Icon name="ArrowLeft2" size={15} /></Link>}</div>;
}

function ToolLink({ href, icon, title, description }: { href: string; icon: "Map1" | "Chart" | "MoneyRecive"; title: string; description: string }) {
  return <Link href={href} className="group rounded-2xl border border-[#e6e9e2] bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-[#c7d2c4] hover:shadow-xl hover:shadow-[#1c3c2b]/5 sm:p-6"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f0f4ee] text-[#4f7058] transition group-hover:bg-[#e6eee3]"><Icon name={icon} size={19} /></span><span className="mt-4 block text-base font-bold text-[#20382a]">{title}</span><span className="mt-2 block text-sm leading-7 text-slate-500">{description}</span><span className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#53765a]">ورود به ابزار <Icon name="ArrowLeft2" size={14} /></span></Link>;
}
