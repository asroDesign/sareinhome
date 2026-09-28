import Link from "next/link";
import { PropertyCard } from "@/components/PropertyCard";
import { listCategories, listProperties, getStats } from "@/lib/queries";
import { formatNumber, toFa } from "@/lib/format";
import { seedAll } from "@/lib/seed";
import { archiveExpired, extraSeed } from "@/lib/extraSeed";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import { SITE_URL } from "@/lib/constants";
import { SetupNeeded } from "@/components/SetupNeeded";

export const dynamic = "force-dynamic";

const categoryPhotos = [
  "photo-1600596542815-ffad4c1539a9",
  "photo-1600607687939-ce8a6c25118c",
  "photo-1600566753086-00f18fb6b3ea",
  "photo-1600047509807-ba8f99d2cdde",
  "photo-1600585154340-be6161a56a0c",
  "photo-1600607687920-4e2a09cf159d",
];

function photo(id: string, width: number) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;
}

export default async function HomePage() {
  let setupError: string | undefined;
  let schemaMissing = false;
  try {
    const seedResult = await seedAll();
    schemaMissing = seedResult.skipped === "schema-missing";
    if (!schemaMissing) {
      await extraSeed();
      await archiveExpired();
    }
  } catch (err) {
    setupError = err instanceof Error ? err.message : String(err);
  }
  if (schemaMissing || setupError) return <SetupNeeded error={setupError} />;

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
  if (queryError || !homeData) return <SetupNeeded error={queryError} />;
  const { featured, latest, cats, stats, faqRows } = homeData;

  const featuredIds = new Set(featured.items.map((property) => property.id));
  const latestItems = latest.items.filter((property) => !featuredIds.has(property.id)).slice(0, 8);

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "املاک‌یاب",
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
      name: "املاک‌یاب",
      url: SITE_URL,
      areaServed: "IR",
      logo: `${SITE_URL}/logo.png`,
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />

      <section className="relative isolate min-h-[590px] overflow-hidden bg-slate-950 text-white md:min-h-[650px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo("photo-1600607687939-ce8a6c25118c", 2200)} alt="خانه‌ای روشن با معماری مدرن" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-l from-slate-950/90 via-slate-950/65 to-slate-950/15" />
        <div className="mx-auto flex min-h-[590px] max-w-7xl flex-col justify-center px-4 py-16 md:min-h-[650px]">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-emerald-300">خانه بعدی‌تان همین‌جاست</p>
            <h1 className="mt-4 text-4xl font-black leading-[1.35] md:text-6xl">برای زندگی، سرمایه‌گذاری یا سفر</h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-white/80 md:text-lg">آگهی‌های خرید و فروش، رهن و اجاره و اقامتگاه‌های روزانه را در یک جا پیدا کنید.</p>
          </div>

          <form action="/properties" method="get" className="mt-9 max-w-4xl rounded-2xl bg-white p-3 text-slate-900 shadow-2xl shadow-black/20">
            <div className="grid gap-3 md:grid-cols-[1fr_1fr_1.3fr_auto]">
              <label className="block">
                <span className="mb-1 block px-1 text-xs font-bold text-slate-500">برای چه کاری؟</span>
                <select name="deal" defaultValue="" className="h-12 w-full rounded-xl bg-slate-50 px-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="">همه آگهی‌ها</option><option value="sale">خرید و فروش</option><option value="rent">رهن و اجاره</option><option value="mortgage">رهن کامل</option><option value="daily">اجاره روزانه</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block px-1 text-xs font-bold text-slate-500">نوع ملک</span>
                <select name="categorySlug" defaultValue="" className="h-12 w-full rounded-xl bg-slate-50 px-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="">همه دسته‌ها</option>{cats.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block px-1 text-xs font-bold text-slate-500">کجا دنبال ملک می‌گردید؟</span>
                <input name="q" placeholder="شهر، محله یا نام ملک" className="h-12 w-full rounded-xl bg-slate-50 px-3 text-sm outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500" />
              </label>
              <button className="mt-auto h-12 rounded-xl bg-emerald-700 px-7 text-sm font-bold text-white transition hover:bg-emerald-800">جستجوی ملک</button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span className="ml-1">جستجوی سریع:</span>
              <Link className="rounded-full bg-slate-50 px-3 py-1.5 hover:bg-emerald-50 hover:text-emerald-800" href="/properties?deal=sale">خرید آپارتمان</Link>
              <Link className="rounded-full bg-slate-50 px-3 py-1.5 hover:bg-emerald-50 hover:text-emerald-800" href="/properties?deal=rent">اجاره خانه</Link>
              <Link className="rounded-full bg-slate-50 px-3 py-1.5 hover:bg-emerald-50 hover:text-emerald-800" href="/daily">اقامت روزانه</Link>
            </div>
          </form>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/85">
            <span><b className="ml-1 text-lg text-white">{toFa(formatNumber(stats.properties))}</b> آگهی فعال</span>
            <span><b className="ml-1 text-lg text-white">{toFa(formatNumber(stats.verified))}</b> ملک تاییدشده</span>
            <span><b className="ml-1 text-lg text-white">{toFa(formatNumber(stats.agencies))}</b> آژانس همکار</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 md:py-20">
        <SectionHeader title="از کجا شروع کنیم؟" subtitle="دسته مورد نظرتان را انتخاب کنید" />
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {cats.slice(0, 12).map((category, index) => (
            <Link key={category.id} href={`/properties?categorySlug=${category.slug}`} className="group relative isolate aspect-[4/3] overflow-hidden rounded-2xl bg-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo(categoryPhotos[index % categoryPhotos.length], 600)} alt={`تصویر دسته ${category.name}`} loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
              <span className="absolute inset-x-3 bottom-3 text-sm font-bold text-white">{category.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-[#f5f6f2] py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="آگهی‌های منتخب" subtitle="گزینه‌های ویژه برای انتخابی مطمئن‌تر" action={{ href: "/properties?featuredOnly=1", label: "همه آگهی‌های ویژه" }} />
          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{featured.items.map((property) => <PropertyCard key={property.id} p={property} />)}</div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 md:py-20">
        <SectionHeader title="اقامت روزانه، با خیال راحت" subtitle="ویلا، سوئیت و خانه‌های مناسب سفر را برای تاریخ دلخواه پیدا کنید" action={{ href: "/daily", label: "دیدن اقامتگاه‌ها" }} />
        <Link href="/daily" className="group relative mt-7 flex min-h-[270px] items-end overflow-hidden rounded-3xl bg-slate-800 p-7 text-white md:min-h-[340px] md:p-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo("photo-1510798831971-661eb04b3739", 1600)} alt="کلبه چوبی در دل طبیعت" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
          <span className="relative max-w-xl"><span className="text-sm font-semibold text-emerald-200">سفر بعدی را از اینجا پیدا کن</span><span className="mt-2 block text-2xl font-extrabold md:text-4xl">اقامتگاه مناسب سفرت را رزرو کن</span><span className="mt-3 inline-block rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-900">جستجوی اقامتگاه‌ها</span></span>
        </Link>
      </section>

      <section className="bg-[#f5f6f2] py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="تازه‌ترین آگهی‌ها" subtitle="ملک‌های تازه ثبت‌شده را ببینید" action={{ href: "/properties", label: "همه آگهی‌ها" }} />
          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{latestItems.map((property) => <PropertyCard key={property.id} p={property} />)}</div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 md:py-20">
        <SectionHeader title="ابزارهای کاربردی ملک" subtitle="برای تصمیم‌گیری آگاهانه‌تر" />
        <div className="mt-7 grid gap-4 md:grid-cols-3">
          <ToolLink href="/map" title="جستجو روی نقشه" description="موقعیت ملک‌ها را در محدوده دلخواه بررسی کنید." />
          <ToolLink href="/tools/price-estimator" title="تخمین قیمت ملک" description="ارزیابی آنلاین قیمت بر اساس مشخصات و منطقه." />
          <ToolLink href="/tools/commission" title="محاسبه کمیسیون" description="هزینه معامله یا اجاره را پیش از توافق بدانید." />
        </div>
      </section>

      {faqRows.length > 0 && <section className="mx-auto max-w-4xl px-4 pb-20">
        <SectionHeader title="پرسش‌های متداول" subtitle="پاسخ کوتاه به سوال‌های رایج" />
        <div className="mt-6 space-y-3">{faqRows.map((faq) => <details key={faq.id} className="group rounded-xl border border-slate-200 bg-white p-5 open:border-emerald-200"><summary className="cursor-pointer list-none font-bold text-slate-900">{faq.question}<span className="float-left text-emerald-700 transition group-open:rotate-45">+</span></summary><p className="mt-3 text-sm leading-7 text-slate-600">{faq.answer}</p></details>)}</div>
      </section>}
    </>
  );
}

function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: { href: string; label: string } }) {
  return <div className="flex items-end justify-between gap-4"><div><h2 className="text-xl font-extrabold text-slate-900 md:text-2xl">{title}</h2>{subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}</div>{action && <Link href={action.href} className="shrink-0 text-xs font-bold text-emerald-800 hover:text-emerald-950 md:text-sm">{action.label} ←</Link>}</div>;
}

function ToolLink({ href, title, description }: { href: string; title: string; description: string }) {
  return <Link href={href} className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg"><span className="text-lg font-bold text-slate-900 group-hover:text-emerald-800">{title}</span><span className="mt-2 block text-sm leading-6 text-slate-500">{description}</span><span className="mt-5 block text-sm font-bold text-emerald-800">ورود به ابزار ←</span></Link>;
}
