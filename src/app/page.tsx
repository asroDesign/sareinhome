import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PropertyCard } from "@/components/PropertyCard";
import { listCategories, listProperties, getStats } from "@/lib/queries";
import { formatNumber } from "@/lib/format";
import { seedAll } from "@/lib/seed";
import { archiveExpired, extraSeed } from "@/lib/extraSeed";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import { getSiteUrl } from "@/lib/site-url";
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
  const SITE_URL = await getSiteUrl();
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


      <div className="bg-[#faf8f4]">
        <section className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6 lg:pt-12">
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
            <div className="py-4 lg:py-10">
              <p className="flex items-center gap-3 text-xs font-bold tracking-wide text-emerald-800"><span className="h-px w-9 bg-emerald-800" />یک انتخاب تازه برای زندگی</p>
              <h1 className="mt-6 text-4xl font-black leading-[1.6] tracking-tight text-[#173d35] sm:text-5xl lg:text-[3.4rem]">جایی برای زندگی.<br /><span className="font-medium text-slate-700">فرصتی برای فردا.</span></h1>
              <p className="mt-5 max-w-md text-sm leading-8 text-slate-500 sm:text-base">از خانه‌ی همیشگی تا اقامت چندروزه؛ ملک مناسب خود را پیدا کنید، جزئیات را مقایسه کنید و آگاهانه تصمیم بگیرید.</p>
              <div className="mt-7 flex flex-wrap gap-3"><Link href="/properties?deal=sale" className="inline-flex items-center gap-3 rounded-xl bg-[#173d35] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-900">مشاهده ملک‌ها <Icon name="ArrowLeft2" size={17} /></Link><Link href="/map" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3.5 text-sm font-bold text-slate-700 transition hover:bg-white"><Icon name="Map1" size={18} />جستجو روی نقشه</Link></div>
              <dl className="mt-9 flex flex-wrap gap-x-9 gap-y-4 border-t border-[#deded5] pt-5">
                {[[stats.properties, "آگهی فعال"], [stats.verified, "ملک تأییدشده"], [stats.agencies, "آژانس همکار"]].map(([value, label]) => <div key={String(label)}><dt className="text-[11px] text-slate-500">{label}</dt><dd className="mt-1 text-xl font-black text-slate-900 font-num">{formatNumber(Number(value))}</dd></div>)}
              </dl>
            </div>
            <div className="relative">
              <div className="overflow-hidden rounded-[2rem] rounded-tl-[6rem] bg-slate-200 shadow-xl shadow-slate-900/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo("photo-1600607687939-ce8a6c25118c", 1400)} alt="فضای روشن یک خانه مدرن با پنجره‌های سرتاسری" fetchPriority="high" className="aspect-[5/4] w-full object-cover lg:aspect-[4/4.2]" />
              </div>
              <div className="absolute bottom-5 right-5 left-5 flex items-center justify-between gap-4 rounded-2xl border border-white/60 bg-white/95 px-5 py-4 shadow-lg backdrop-blur"><div><p className="text-xs text-slate-500">خانه، بیشتر از یک آدرس است</p><p className="mt-1 text-sm font-extrabold text-slate-900">انتخابی متناسب با سبک زندگی شما</p></div><Icon name="House2" size={27} className="shrink-0 text-emerald-800" /></div>
            </div>
          </div>
          <form action="/properties" method="get" className="relative mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_15px_50px_-25px_rgba(15,23,42,.2)] sm:p-6">
            <div className="mb-5 flex items-center gap-2 text-sm font-extrabold text-slate-900"><Icon name="SearchNormal1" size={18} className="text-emerald-800" />ملک مورد نظرتان را پیدا کنید</div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr_auto]">
              <label className="text-xs font-bold text-slate-600">نوع معامله<select name="deal" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-emerald-700"><option value="">همه معاملات</option><option value="sale">خرید و فروش</option><option value="rent">رهن و اجاره</option><option value="mortgage">رهن کامل</option><option value="daily">اجاره روزانه</option></select></label>
              <label className="text-xs font-bold text-slate-600">نوع ملک<select name="categorySlug" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-emerald-700"><option value="">همه دسته‌ها</option>{cats.map(c => <option key={c.id} value={c.slug}>{c.name}</option>)}</select></label>
              <label className="text-xs font-bold text-slate-600">شهر، محله یا نام ملک<input name="q" placeholder="کجا را در نظر دارید؟" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-emerald-700" /></label>
              <button className="mt-auto flex h-12 items-center justify-center gap-3 rounded-xl bg-[#173d35] px-7 text-sm font-bold text-white transition hover:bg-emerald-900">جستجو <Icon name="ArrowLeft2" size={18} /></button>
            </div>
          </form>
        </section>
      </div>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <SectionHeader title="هر سبک زندگی، یک انتخاب" subtitle="از میان دسته‌بندی‌های املاک شروع کنید" />
        <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {cats.slice(0, 12).map((category, index) => <Link key={category.id} href={"/properties?categorySlug=" + category.slug} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-emerald-300 hover:shadow-lg hover:shadow-slate-900/5"><div className="overflow-hidden bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo(categoryPhotos[index % categoryPhotos.length], 500)} alt={category.name} loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" />
          </div><div className="flex items-center justify-between gap-2 px-3 py-4"><span className="text-xs font-bold text-slate-800">{category.name}</span><Icon name="ArrowLeft2" size={14} className="shrink-0 text-emerald-700" /></div></Link>)}
        </div>
      </section>

      {featured.items.length > 0 && <section className="border-y border-slate-100 bg-[#f6f7f5] py-14 lg:py-20"><div className="mx-auto max-w-7xl px-4 sm:px-6"><SectionHeader title="آگهی‌های منتخب" subtitle="گزینه‌های ویژه؛ با جزئیاتی که ارزش دیدن دارند" action={{ href: "/properties?featuredOnly=1", label: "همه آگهی‌های ویژه" }} /><div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{featured.items.map(property => <PropertyCard key={property.id} p={property} />)}</div></div></section>}

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="grid overflow-hidden rounded-[2rem] bg-[#173d35] text-white md:grid-cols-2">
          <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-14"><p className="text-xs font-bold text-emerald-200">چند روز، دور از روزمرگی</p><h2 className="mt-4 text-3xl font-black leading-relaxed">سفر بعدی‌تان<br />از اینجا شروع می‌شود.</h2><p className="mt-4 text-sm leading-8 text-emerald-50/75">اقامتگاه‌های روزانه را ببینید؛ تاریخ سفر و تعداد مهمان‌ها را انتخاب کنید و پیشنهاد میزبان‌ها را دریافت کنید.</p><div className="mt-6 flex flex-wrap gap-3"><Link href="/daily" className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-emerald-950 transition hover:bg-emerald-50">دیدن اقامتگاه‌ها</Link><Link href="/inquiry" className="rounded-xl border border-white/30 px-5 py-3 text-sm font-bold transition hover:bg-white/10">استعلام هوشمند رزرو</Link></div></div>
          <div className="min-h-64 md:min-h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo("photo-1510798831971-661eb04b3739", 1100)} alt="کلبه‌ای چوبی در طبیعت برای اقامت کوتاه" loading="lazy" className="h-full max-h-[530px] w-full object-cover" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:pb-20">
        <SectionHeader title="تازه به بازار آمده‌اند" subtitle="جدیدترین آگهی‌های ثبت‌شده" action={{ href: "/properties", label: "مشاهده همه" }} />
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{latestItems.map(property => <PropertyCard key={property.id} p={property} />)}</div>
        {latestItems.length === 0 && <p className="mt-6 rounded-2xl bg-slate-50 p-8 text-center text-sm text-slate-500">آگهی تازه‌ای برای نمایش وجود ندارد.</p>}
      </section>

      <section className="border-y border-slate-200 bg-[#faf8f4] py-14"><div className="mx-auto max-w-7xl px-4 sm:px-6"><SectionHeader title="با اطلاعات بیشتر تصمیم بگیرید" subtitle="ابزارهایی برای بررسی موقعیت، قیمت و هزینه‌های معامله" /><div className="mt-7 grid gap-4 md:grid-cols-3"><ToolLink href="/map" title="جستجو روی نقشه" description="ملک‌ها را بر اساس موقعیت و محدوده دلخواه مقایسه کنید." /><ToolLink href="/tools/price-estimator" title="تخمین قیمت ملک" description="ارزیابی قیمت با توجه به مشخصات و منطقه ملک." /><ToolLink href="/tools/commission" title="محاسبه کمیسیون" description="هزینه معامله را پیش از رسیدن به توافق بررسی کنید." /></div></div></section>

      {faqRows.length > 0 && <section className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[.7fr_1.3fr] lg:py-20"><div><p className="text-xs font-bold text-emerald-800">راهنمای شما</p><h2 className="mt-3 text-2xl font-black text-slate-900">پرسش‌های متداول</h2><p className="mt-3 text-sm leading-7 text-slate-500">پاسخ پرسش‌های رایج را بخوانید یا با پشتیبانی در ارتباط باشید.</p><Link href="/support" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-emerald-800">ارتباط با پشتیبانی <Icon name="ArrowLeft2" size={16} /></Link></div><div className="divide-y divide-slate-200 border-y border-slate-200">{faqRows.map(faq => <details key={faq.id} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-sm font-bold text-slate-900">{faq.question}<span className="text-xl font-normal text-emerald-800 transition group-open:rotate-45">+</span></summary><p className="mt-3 text-sm leading-8 text-slate-600">{faq.answer}</p></details>)}</div></section>}

    </>
  );
}

function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: { href: string; label: string } }) {
  return <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-xl font-extrabold text-slate-900 md:text-2xl">{title}</h2>{subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}</div>{action && <Link href={action.href} className="shrink-0 text-xs font-bold text-emerald-800 hover:text-emerald-950 md:text-sm">{action.label} ←</Link>}</div>;
}

function ToolLink({ href, title, description }: { href: string; title: string; description: string }) {
  return <Link href={href} className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg"><span className="text-lg font-bold text-slate-900 group-hover:text-emerald-800">{title}</span><span className="mt-2 block text-sm leading-6 text-slate-500">{description}</span><span className="mt-5 block text-sm font-bold text-emerald-800">ورود به ابزار ←</span></Link>;
}
